import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { building, dev } from "$app/environment";
import sequelizePackage, { type Model, type ModelOptions } from "sequelize";
import type { Deliberation, Memory } from "../models/+deliberations";
import { env } from "$env/dynamic/private";
import pg from "pg";

const { Sequelize, DataTypes } = sequelizePackage;

function createDatabase() {
    if (dev && !env.DB_HOST && !env.DB_USER && !env.DB_PASS && !env.DB_NAME) {
        const directory = join(homedir(), ".simulacrum");
        mkdirSync(directory, { recursive: true, mode: 0o700 });
        return new Sequelize({
            dialect: "sqlite",
            storage: join(directory, "sessions.sqlite"),
            logging: false
        });
    }

    return new Sequelize(`postgresql://${env.DB_USER}:${env.DB_PASS}@${env.DB_HOST}/${env.DB_NAME}`, {
        dialect: "postgres",
        dialectModule: pg,
        logging: console.log,
        dialectOptions: {
            ssl: { require: true, rejectUnauthorized: false }
        }
    });
}

export const sequelize = createDatabase();

export const DeliberationORM = sequelize.define(
    "deliberations", /* table name: 'deliberations', object name: 'DeliberationORM */
    {
        username: {
            type: DataTypes.STRING, 
        }, 
        unique_id: {
            type: DataTypes.UUID, 
            allowNull: false, 
            primaryKey: true
        }, 
        organization: { 
            type: DataTypes.STRING
        },
        state: { 
            type: DataTypes.STRING
        },
        policy_topic: { 
            type: DataTypes.STRING
        },
        ideology: { 
            type: DataTypes.STRING
        },
        lawmaker_name: { 
            type: DataTypes.STRING
        },
        degree_of_support: {
            type: DataTypes.FLOAT, 
            allowNull: true
        },
        persona: {
            type: DataTypes.TEXT, 
            allowNull: true
        },
        memory: { 
            type: DataTypes.JSON, 
            allowNull: true
        },
        sensemaking: {
            type: DataTypes.JSON, 
            allowNull: true
        }, 
        conversation_turn: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        guardrail_tripwire: {
            type: DataTypes.BOOLEAN,
            allowNull: true 
        },
        guardrail_reason: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        guardrail_timestamp: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: DataTypes.NOW
        },

    }, {
        sequelize, 
        modelName: "deliberations",
        tableName: "deliberations"
    } as ModelOptions,
);

if (sequelize.getDialect() === "sqlite") {
    // Finish creating the local table before the first form submission can use it.
    await sequelize.sync();
} else if (!building) {
    sequelize.authenticate()
        .then(() => sequelize.sync({ alter: true }))
        .then(() => console.log("PostgreSQL connected and tables synced"))
        .catch((err) => console.error("PostgreSQL connection failed:", err));
}

export async function validateAndRetrieveDeliberation( uuid:any ) { 
    const delibsRecord = await sequelize.models.deliberations.findByPk(uuid)
 
    // console.log(delibsRecord)
    if (delibsRecord == null || delibsRecord == undefined){
        console.error("No deliberation instance found.")
        return null;
    }
    return delibsRecord;

}

export async function updateDeliberationRecord ( record: Model, d: Deliberation, savedMemory:Array<Memory> ) { 
    try {
        await record.reload();
        return await record.update({
            memory: savedMemory,
            conversation_turn: d.conversation_turn,
            guardrail_tripwire: d.guardrail_triggered ?? false,
            guardrail_reason: d.guardrail_reason ?? null,
            guardrail_timestamp: d.guardrail_triggered ? new Date() : null, 
        }) 
    } catch(err) {
        console.error("Failed to update deliberation memory and guardrails:", err);
        throw err;
    }
}

export async function updateDeliberationSensemaking( record: Model, d: Deliberation) {
    try {
        await record.reload(); 
        return await record.update({
            sensemaking: d.userSensemaking
        })
    } catch(err) {
        console.error("Failed to update deliberation sensemaking:", err);
        throw err; 
    }
}
