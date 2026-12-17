<script lang="ts">
  import Notification from "$models/Notification.svelte";
  import { enhance } from "$app/forms";
  import { fade } from "svelte/transition";
  import {
    randomElement,
    genders,
    ethnicities,
    ageBrackets,
    ideology as ideologies,
    usStates
  } from "$models/+utils";
  import { lawmakers, matchLawmaker, avatarAssets, type Lawmaker } from "$lib/lawmakers";
  import type { PageProps } from "./$types";

  let { data, form }: PageProps = $props();

  const genderLabels: Record<string, string> = {
    female: "Female",
    male: "Male",
    nonbinary: "Non-binary",
    "prefer-not-to-say": "Prefer not to say"
  };

  const ethnicityLabels: Record<string, string> = {
    "hispanic-latino": "Hispanic / Latino",
    "white-non-hispanic": "White, non-Hispanic",
    "black-african-american": "Black / African American",
    asian: "Asian",
    "native-american": "Native American",
    "pacific-islander": "Pacific Islander",
    "prefer-not-to-say": "Prefer not to say"
  };

  type LawmakerMode = "none" | "random" | "specify";

  let mode = $state<LawmakerMode>("none");
  let lawmakerMedia = $state<"video" | "audio">("video");
  let isSubmitting = $state(false);
  let ideologyIndex = $state(2);

  let lawmaker = $state({
    lawmaker_name: "",
    gender: "",
    ethnicity: "",
    age: "",
    state: "",
    ideology: ideologies[2]
  });

  /* The slider is the source of truth for ideology when specifying by hand. */
  $effect(() => {
    if (mode === "specify") lawmaker.ideology = ideologies[ideologyIndex];
  });

  const missing = $derived(form?.is_missing ?? []);
  const lawmakerIncomplete = $derived(
    ["lawmaker_name", "ideology", "state", "ethnicity", "gender", "age"].some((f) =>
      missing.includes(f)
    )
  );

  const matched = $derived(matchLawmaker(lawmaker));
  const assets = $derived(lawmakerMedia === "video" ? avatarAssets(matched?.id) : null);
  let preview = $state<"listening" | "speaking" | null>(null);
  let previewFailed = $state(false);

  function chooseProfile(person: Lawmaker) {
    preview = null;
    previewFailed = false;
    lawmaker.lawmaker_name = person.name;
    lawmaker.gender = person.gender;
    lawmaker.ethnicity = person.ethnicity;
    lawmaker.age = person.age;
  }

  function generateRandom() {
    chooseProfile(randomElement(lawmakers.filter((p) => p.id !== matched?.id)));
    lawmaker.state = randomElement(usStates);
    lawmaker.ideology = randomElement(ideologies);
    mode = "random";
  }

  function specifyManually() {
    lawmaker = {
      lawmaker_name: "",
      gender: "",
      ethnicity: "",
      age: "",
      state: "",
      ideology: ideologies[ideologyIndex]
    };
    mode = "specify";
  }
</script>

<div class="ls-page">
  <header class="intro">
    <p class="ls-eyebrow ls-brand">Legislative Simulacrum</p>
    <h1>Practice your advocacy with a virtual lawmaker</h1>
    <p class="ls-lede">
      Tell us about yourself and the policy you are advocating for, then choose who you would
      like to meet. The whole session takes about 20 minutes.
    </p>
    <form method="POST" action="/?/end" class="privacy">
      {data.shareTranscript ? "You can review a de-identified transcript before sharing." : "Transcript sharing is off."}
      <button type="submit">Change privacy settings</button>
    </form>
  </header>

  {#if form?.server_error}
    <div class="server-error">
      <Notification error title="Meeting setup failed" message={form.server_error} />
    </div>
  {/if}

  <form
    id="begin-delibs-survey-form"
    autocomplete="off"
    method="POST"
    action="?/submit"
    data-sveltekit-keepfocus
    use:enhance={() => {
      isSubmitting = true;
      return async ({ update }) => {
        await update();
        isSubmitting = false;
      };
    }}
  >
    <div class="form-grid">
      <!-- ------------------------------------------------------ advocate -->
      <section class="ls-card">
        <h2>About you</h2>

        <div class="fields">
          <label class="ls-field">
            <span>Display name</span>
            <input
              class="ls-input"
              type="text"
              name="username"
              placeholder="Jordan Rivera"
              aria-invalid={missing.includes("username")}
            />
            <span class="ls-hint">You can use a nickname.</span>
            {#if missing.includes("username")}
              <span class="ls-error" transition:fade>Please enter your name.</span>
            {/if}
          </label>

          <label class="ls-field">
            <span>Organization</span>
            <input
              class="ls-input"
              type="text"
              name="organization"
              placeholder="STRIPED"
              aria-invalid={missing.includes("organization")}
            />
            <span class="ls-hint">Enter N/A if you are not representing an organization.</span>
            {#if missing.includes("organization")}
              <span class="ls-error" transition:fade>Please enter an organization, or N/A.</span>
            {/if}
          </label>

          <label class="ls-field">
            <span>What policy are you advocating for?</span>
            <textarea
              class="ls-textarea"
              name="policy_topic"
              placeholder="The Out of Kids' Hands campaign — restricting the sale of diet pills and muscle-building supplements to minors…"
              aria-invalid={missing.includes("policy_topic")}
            ></textarea>
            <span class="ls-hint">
              A sentence or two is plenty. The lawmaker will ask you to say more.
            </span>
            {#if missing.includes("policy_topic")}
              <span class="ls-error" transition:fade>Please describe your policy topic.</span>
            {/if}
          </label>
        </div>
      </section>

      <!-- ------------------------------------------------------ lawmaker -->
      <section class="ls-card">
        <h2>Who you will meet</h2>

        <fieldset class="media-choice">
          <legend>How should the lawmaker join?</legend>
          <div class="row">
            <label>
              <input type="radio" name="lawmaker_media" value="video" bind:group={lawmakerMedia} />
              With video
            </label>
            <label>
              <input type="radio" name="lawmaker_media" value="audio" bind:group={lawmakerMedia}
                onchange={() => preview = null} />
              Audio only
            </label>
          </div>
          <p class="ls-hint">Your camera starts off either way. Select <strong>Start video</strong> during the call to see your own private preview.</p>
        </fieldset>

        <label class="ls-field library">
          <span>Lawmaker library</span>
          <select class="ls-select" value={mode === "random" ? matched?.id : ""}
            onchange={(event) => {
              const person = lawmakers.find((p) => p.id === event.currentTarget.value);
              if (person) {
                chooseProfile(person);
                if (!lawmaker.state) lawmaker.state = randomElement(usStates);
                mode = "random";
              }
            }}>
            <option disabled value="">Choose a profile…</option>
            {#each lawmakers as person}
              <option value={person.id}>{person.name} · {person.age} · {genderLabels[person.gender]} · {ethnicityLabels[person.ethnicity]}</option>
            {/each}
          </select>
        </label>

        {#if mode === "none"}
          <div class="chooser">
            <p class="ls-lede">
              Choose a fictional lawmaker from the library, select one at random, or describe your own.
            </p>
            <button class="ls-btn" type="button" onclick={generateRandom}>
              Generate a random lawmaker
            </button>
            <button class="ls-btn ls-btn--secondary" type="button" onclick={specifyManually}>
              Describe one myself
            </button>
          </div>
        {/if}

        {#if mode === "random"}
          <div class="fields">
            {#if matched && assets}
              <div class="profile">
                {#if preview}
                  {#key preview}
                    <video class="portrait" aria-label={`${matched.name} ${preview}`}
                      src={assets[preview]} poster={assets.portrait} muted autoplay playsinline
                      onended={() => preview = null}
                      onerror={() => { preview = null; previewFailed = true; }}></video>
                  {/key}
                {:else}
                  <img class="portrait" src={assets.portrait} alt={`Simulated portrait of ${matched.name}`} />
                {/if}
                <div class="details">
                  <strong>{matched.name}</strong>
                  <div>{matched.age} · {genderLabels[matched.gender]}</div>
                  <div>{ethnicityLabels[matched.ethnicity]}</div>
                  <p class="ls-hint">Silent video preview</p>
                  <div class="preview">
                    {#each ["listening", "speaking"] as const as clip}
                      <button type="button" class="ls-btn" class:ls-btn--secondary={preview !== clip}
                        aria-pressed={preview === clip}
                        onclick={() => { previewFailed = false; preview = preview === clip ? null : clip; }}>
                        {clip === "listening" ? "Listening" : "Speaking"}
                      </button>
                    {/each}
                  </div>
                  {#if previewFailed}
                    <p class="ls-hint" role="status">Video preview unavailable.</p>
                  {/if}
                </div>
              </div>
            {/if}
            <label class="ls-field">
              <span>State</span>
              <select class="ls-select" name="state" bind:value={lawmaker.state}>
                {#each usStates as state}<option value={state}>{state}</option>{/each}
              </select>
            </label>
            <label class="ls-field">
              <span>Political orientation</span>
              <select class="ls-select" name="ideology" bind:value={lawmaker.ideology}>
                {#each ideologies as ideology}<option value={ideology}>{ideology}</option>{/each}
              </select>
            </label>

            <input type="hidden" name="lawmaker_name" value={lawmaker.lawmaker_name} />
            <input type="hidden" name="gender" value={lawmaker.gender} />
            <input type="hidden" name="ethnicity" value={lawmaker.ethnicity} />
            <input type="hidden" name="age" value={lawmaker.age} />

            <div class="row">
              <button class="ls-btn ls-btn--secondary" type="button" onclick={generateRandom}>
                Generate another
              </button>
              <button class="ls-btn ls-btn--secondary" type="button" onclick={specifyManually}>
                Describe one myself
              </button>
            </div>
          </div>
        {/if}

        {#if mode === "specify"}
          <div class="fields">
            <label class="ls-field">
              <span>Fictional name</span>
              <input
                class="ls-input"
                type="text"
                name="lawmaker_name"
                bind:value={lawmaker.lawmaker_name}
                placeholder="Representative Dana Whitfield"
                aria-invalid={missing.includes("lawmaker_name")}
              />
            </label>

            <div class="row">
              <label class="ls-field">
                <span>Gender</span>
                <select
                  class="ls-select"
                  name="gender"
                  bind:value={lawmaker.gender}
                  aria-invalid={missing.includes("gender")}
                >
                  <option value="">Select…</option>
                  {#each genders as g}
                    <option value={g}>{genderLabels[g] ?? g}</option>
                  {/each}
                </select>
              </label>

              <label class="ls-field">
                <span>Age</span>
                <select
                  class="ls-select"
                  name="age"
                  bind:value={lawmaker.age}
                  aria-invalid={missing.includes("age")}
                >
                  <option value="">Select…</option>
                  {#each ageBrackets as a}
                    <option value={a}>{a}</option>
                  {/each}
                </select>
              </label>
            </div>

            <label class="ls-field">
              <span>Ethnicity</span>
              <select
                class="ls-select"
                name="ethnicity"
                bind:value={lawmaker.ethnicity}
                aria-invalid={missing.includes("ethnicity")}
              >
                <option value="">Select…</option>
                {#each ethnicities as e}
                  <option value={e}>{ethnicityLabels[e] ?? e}</option>
                {/each}
              </select>
            </label>

            <label class="ls-field">
              <span>State</span>
              <select
                class="ls-select"
                name="state"
                bind:value={lawmaker.state}
                aria-invalid={missing.includes("state")}
              >
                <option value="">Select…</option>
                {#each usStates as s}
                  <option value={s}>{s}</option>
                {/each}
              </select>
            </label>

            <div class="ls-field">
              <span>Political orientation</span>
              <input
                class="slider"
                type="range"
                min="0"
                max={ideologies.length - 1}
                step="1"
                bind:value={ideologyIndex}
                aria-label="Political orientation"
              />
              <input type="hidden" name="ideology" value={lawmaker.ideology} />
              <span class="ls-hint">Selected: <strong>{lawmaker.ideology}</strong></span>
            </div>

            {#if lawmakerMedia === "video" && lawmaker.age && lawmaker.gender && lawmaker.ethnicity && !matched}
              <p class="ls-hint">This combination has no matching portrait. You can continue with audio and initials, or choose a library profile above.</p>
            {/if}
            <button class="ls-btn ls-btn--secondary" type="button" onclick={generateRandom}>
              Generate one for me instead
            </button>
          </div>
        {/if}

        {#if lawmakerIncomplete}
          <Notification error title="Incomplete lawmaker profile" message="Complete all fields in the lawmaker profile before submitting." />
        {/if}
      </section>
    </div>

    <div class="submit-row">
      <button class="ls-btn" type="submit" disabled={isSubmitting || mode === "none"}>
        {#if isSubmitting}<span class="ls-spinner"></span>{/if}
        {isSubmitting ? "Setting up your meeting…" : "Start the meeting"}
      </button>
      {#if mode === "none"}
        <span class="ls-hint">Choose a lawmaker above to continue.</span>
      {/if}
    </div>
  </form>
</div>

{#if isSubmitting}
  <div class="overlay" transition:fade>
    <div class="overlay-card">
      <div class="ls-spinner" style="width:2.5rem;height:2.5rem;border-width:3px"></div>
      <p style="margin:0">Setting up your meeting…</p>
    </div>
  </div>
{/if}

<style>
  .intro {
    max-width: var(--ls-measure);
    margin-bottom: 1.75rem;
  }

  .privacy { color: var(--ls-text-muted); font-size: 0.9rem; }
  .privacy button { background: none; border: 0; color: var(--ls-accent); font: inherit; text-decoration: underline; cursor: pointer; }

  .media-choice { min-width: 0; padding: 0; border: 0; margin: 1rem 0 0; }
  .media-choice legend { padding: 0; font-weight: 600; font-size: 0.9rem; margin-bottom: 0.4rem; }
  .media-choice label {
    flex: 1 1 8rem;
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.65rem 0.8rem;
    cursor: pointer;
    border: 1px solid var(--ls-border-strong);
    border-radius: var(--ls-radius);
    font-size: 0.95rem;
  }
  .media-choice input { margin: 0; accent-color: var(--ls-accent); }
  .media-choice label:has(:checked) {
    color: var(--ls-accent);
    border-color: var(--ls-accent);
    background: var(--ls-accent-soft);
    font-weight: 600;
  }
  .media-choice p { margin: 0.45rem 0 0; }
  .library { margin-top: 1rem; }
  .library select { min-width: 0; text-overflow: ellipsis; }
  .profile {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
  }
  .portrait { width: min(100%, 13rem); aspect-ratio: 1; border-radius: var(--ls-radius); }
  .details { font-size: 0.9rem; color: var(--ls-text-muted); }
  .details strong { font-size: 1.1rem; color: var(--ls-text); }
  .details p { margin: 1rem 0 0.3rem; }
  .preview { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .preview button { padding: 0.45rem 0.7rem; font-size: 0.85rem; }

  .server-error {
    margin-bottom: 1.25rem;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
    gap: 1.25rem;
    align-items: start;
  }

  .fields {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    margin-top: 1rem;
  }

  .chooser {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    margin-top: 1rem;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .row > .ls-field {
    flex: 1 1 10rem;
  }

  .slider {
    width: 100%;
    accent-color: var(--ls-accent);
  }

  .submit-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
    margin-top: 1.5rem;
  }

  .overlay {
    position: fixed;
    inset: 0;
    z-index: 999;
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--ls-bg) 80%, transparent);
    backdrop-filter: blur(4px);
  }

  .overlay-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.25rem;
    padding: 2.5rem 3rem;
    background: var(--ls-surface);
    border: 1px solid var(--ls-border);
    border-radius: var(--ls-radius-lg);
    box-shadow: var(--ls-shadow-lg);
    color: var(--ls-accent);
  }
</style>
