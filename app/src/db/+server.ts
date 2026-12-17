import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import sequelizePackage from 'sequelize';
import pg from 'pg';

const { Sequelize, DataTypes } = sequelizePackage;

function createDatabase() {
    if (dev && !env.DB_HOST && !env.DB_USER && !env.DB_PASS && !env.DB_NAME) {
        const directory = join(homedir(), '.simulacrum');
        mkdirSync(directory, { recursive: true, mode: 0o700 });
        return new Sequelize({
            dialect: 'sqlite',
            storage: join(directory, 'sessions.sqlite'),
            logging: false
        });
    }

    if (!env.DB_HOST || !env.DB_USER || !env.DB_PASS || !env.DB_NAME) {
        throw new Error('Transcript database is not configured.');
    }
    return new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASS, {
        host: env.DB_HOST,
        dialect: 'postgres',
        dialectModule: pg,
        logging: false,
        dialectOptions: { ssl: { require: true } }
    });
}

async function openTranscripts() {
    const db = createDatabase();
    const transcripts = db.define('consented_transcripts', {
        id: { type: DataTypes.UUID, primaryKey: true },
        transcript: { type: DataTypes.TEXT, allowNull: false }
    }, { timestamps: false });
    try {
        await transcripts.sync();
        return transcripts;
    } catch (error) {
        await db.close();
        throw error;
    }
}

let table: ReturnType<typeof openTranscripts> | undefined;

// The key is an independent random ID, never a login token or session ID.
export async function saveReviewedTranscript(id: string, transcript: string) {
    table ??= openTranscripts().catch(error => {
        table = undefined;
        throw error;
    });
    await (await table).upsert({ id, transcript });
}
