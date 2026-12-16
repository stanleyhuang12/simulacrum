# Fictional lawmaker library

Open **Lawmaker library** on the meeting form, choose a name, then select **Listening** or **Speaking** to preview either silent clip. Each preview plays once. No meeting, API key or microphone is needed for the preview. **Generate a random lawmaker** also draws from this library.

The meeting shows the same person throughout the briefing and call. Their mouth begins moving when the reply audio plays. The listening loop resumes between replies. These prerecorded movements follow the speaker's turn and can repeat during a long answer. They do not reproduce the individual sounds of each word. The speech service supplies the voice separately.

With reduced motion enabled, the meeting shows the still portrait. The still also sits behind the clips as a fallback while video loads.

## Who is represented

The [roster](../src/lib/lawmakers.json) contains 30 fictional adults. The six age brackets and six ethnicity categories each have five profiles. Each of the three gender categories has ten. Every gender appears in every age bracket and every ethnicity category. These are design choices for testing. The demographic labels describe the fictional profiles and were assigned before image generation.

Only **age range, gender and ethnicity** select the portrait. Changing the state, political orientation, name or topic leaves it unchanged. A manual selection of “Prefer not to say” accepts any value for that field. With multiple eligible profiles, the first in roster order is used. Of the 108 fully specified combinations, 30 have a portrait. The remaining 78 use the chosen name's initial and retain the audio conversation.

## Visual review

The sheet runs left to right from 01 to 30. Select a name in the table for its full portrait. The last two columns link directly to the silent videos. The visual descriptions summarize the original briefs.

![All 30 fictional portraits in roster order](lawmaker-portraits.jpg)

| ID | Name | Age | Gender | Ethnicity | Portrait brief | Listening | Speaking |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | [Jordan Ellison](../static/lawmakers/01/portrait.jpg) | 18–24 | Non-binary | Black / African American | Deep brown complexion, oval face, close natural curls. Navy jacket, pale blue open collar. | [Listen](../static/lawmakers/01/listening.mp4) | [Speak](../static/lawmakers/01/speaking.mp4) |
| 02 | [Camila Serrano](../static/lawmakers/02/portrait.jpg) | 18–24 | Female | Hispanic / Latino | Light olive complexion, freckles, dark hair pulled into a low bun. Slate blazer, ivory crew neck. | [Listen](../static/lawmakers/02/listening.mp4) | [Speak](../static/lawmakers/02/speaking.mp4) |
| 03 | [Riley Linford](../static/lawmakers/03/portrait.jpg) | 25–34 | Non-binary | Asian | Medium brown complexion, round face, chin-length black bob. Teal jacket, small gold studs. | [Listen](../static/lawmakers/03/listening.mp4) | [Speak](../static/lawmakers/03/speaking.mp4) |
| 04 | [Evan Kessler](../static/lawmakers/04/portrait.jpg) | 25–34 | Male | White, non-Hispanic | Fair complexion, wavy auburn hair, narrow jaw. Charcoal jacket, white shirt, knit tie. | [Listen](../static/lawmakers/04/listening.mp4) | [Speak](../static/lawmakers/04/speaking.mp4) |
| 05 | [Kai Tavita](../static/lawmakers/05/portrait.jpg) | 25–34 | Non-binary | Pacific Islander | Warm tan complexion, short dark waves, trimmed beard. Navy sport coat, soft gray shirt. | [Listen](../static/lawmakers/05/listening.mp4) | [Speak](../static/lawmakers/05/speaking.mp4) |
| 06 | [Darius Whitlow](../static/lawmakers/06/portrait.jpg) | 25–34 | Male | Black / African American | Dark brown complexion, high cheekbones, shoulder-length twists. Muted green blazer, cream blouse. | [Listen](../static/lawmakers/06/listening.mp4) | [Speak](../static/lawmakers/06/speaking.mp4) |
| 07 | [Elena Valera](../static/lawmakers/07/portrait.jpg) | 25–34 | Female | Hispanic / Latino | Light brown complexion, broad forehead, straight brows. Slate headscarf, navy jacket, white blouse. | [Listen](../static/lawmakers/07/listening.mp4) | [Speak](../static/lawmakers/07/speaking.mp4) |
| 08 | [Casey Reed](../static/lawmakers/08/portrait.jpg) | 35–44 | Non-binary | Native American | Olive complexion, dark side part, fine lines around the eyes. Charcoal blazer, pale blue shirt, thin glasses. | [Listen](../static/lawmakers/08/listening.mp4) | [Speak](../static/lawmakers/08/speaking.mp4) |
| 09 | [Andre Merritt](../static/lawmakers/09/portrait.jpg) | 35–44 | Male | Black / African American | Deep brown complexion, shaved head, short goatee. Navy suit, muted teal tie. | [Listen](../static/lawmakers/09/listening.mp4) | [Speak](../static/lawmakers/09/speaking.mp4) |
| 10 | [Morgan Halden](../static/lawmakers/10/portrait.jpg) | 35–44 | Female | White, non-Hispanic | Fair complexion, loose blond waves tucked behind the ears. Dark green jacket, white shell. | [Listen](../static/lawmakers/10/listening.mp4) | [Speak](../static/lawmakers/10/speaking.mp4) |
| 11 | [Daniel Park](../static/lawmakers/11/portrait.jpg) | 18–24 | Male | Asian | Medium tan complexion, tapered black hair, rounded chin. Gray suit, white shirt, navy tie. | [Listen](../static/lawmakers/11/listening.mp4) | [Speak](../static/lawmakers/11/speaking.mp4) |
| 12 | [Leilani Mata](../static/lawmakers/12/portrait.jpg) | 35–44 | Female | Pacific Islander | Brown complexion, shoulder-length curls, arched brows. Ink blue cardigan over a collared shirt. | [Listen](../static/lawmakers/12/listening.mp4) | [Speak](../static/lawmakers/12/speaking.mp4) |
| 13 | [Taylor Kim](../static/lawmakers/13/portrait.jpg) | 35–44 | Non-binary | Asian | Light complexion, cropped brown hair, defined cheekbones. Navy jacket, stone crew neck, small silver studs. | [Listen](../static/lawmakers/13/listening.mp4) | [Speak](../static/lawmakers/13/speaking.mp4) |
| 14 | [Denise Harwell](../static/lawmakers/14/portrait.jpg) | 45–54 | Female | Black / African American | Medium brown complexion, short natural curls graying at the temples, slate blazer, pale blue blouse. | [Listen](../static/lawmakers/14/listening.mp4) | [Speak](../static/lawmakers/14/speaking.mp4) |
| 15 | [Grant Preston](../static/lawmakers/15/portrait.jpg) | 45–54 | Male | Native American | Fair complexion, receding sandy hair, fine smile lines. Dark blue suit, charcoal tie. | [Listen](../static/lawmakers/15/listening.mp4) | [Speak](../static/lawmakers/15/speaking.mp4) |
| 16 | [Maya Ishida](../static/lawmakers/16/portrait.jpg) | 45–54 | Female | Asian | Warm olive complexion, straight dark bob with a silver streak. Camel jacket, navy shell, narrow glasses. | [Listen](../static/lawmakers/16/listening.mp4) | [Speak](../static/lawmakers/16/speaking.mp4) |
| 17 | [Jonah Tuala](../static/lawmakers/17/portrait.jpg) | 45–54 | Male | Pacific Islander | Dark brown complexion, short salt-and-pepper hair, square jaw. Gray jacket, ivory open collar. | [Listen](../static/lawmakers/17/listening.mp4) | [Speak](../static/lawmakers/17/speaking.mp4) |
| 18 | [Rowan Ellis](../static/lawmakers/18/portrait.jpg) | 18–24 | Non-binary | Native American | Light tan complexion, swept-back black hair, soft jawline. Teal cardigan, white collar, simple stud earrings. | [Listen](../static/lawmakers/18/listening.mp4) | [Speak](../static/lawmakers/18/speaking.mp4) |
| 19 | [Alex Calderón](../static/lawmakers/19/portrait.jpg) | 45–54 | Non-binary | Hispanic / Latino | Medium brown complexion, short dark beard with gray at the chin. Navy blazer, pale gray shirt. | [Listen](../static/lawmakers/19/listening.mp4) | [Speak](../static/lawmakers/19/speaking.mp4) |
| 20 | [Robin Bellamy](../static/lawmakers/20/portrait.jpg) | 55–64 | Non-binary | Black / African American | Deep brown complexion, short silver coils, high forehead. Forest green jacket, cream blouse. | [Listen](../static/lawmakers/20/listening.mp4) | [Speak](../static/lawmakers/20/speaking.mp4) |
| 21 | [Drew Langford](../static/lawmakers/21/portrait.jpg) | 55–64 | Non-binary | White, non-Hispanic | Fair complexion, straight gray hair, softly lined cheeks. Charcoal suit, pale blue shirt, round glasses. | [Listen](../static/lawmakers/21/listening.mp4) | [Speak](../static/lawmakers/21/speaking.mp4) |
| 22 | [Helen Brooks](../static/lawmakers/22/portrait.jpg) | 55–64 | Female | Native American | Tan complexion, shoulder-length dark hair with gray at the part. Navy blazer, muted sage blouse. | [Listen](../static/lawmakers/22/listening.mp4) | [Speak](../static/lawmakers/22/speaking.mp4) |
| 23 | [Tomás Escobar](../static/lawmakers/23/portrait.jpg) | 55–64 | Male | Hispanic / Latino | Olive complexion, bald crown, neatly trimmed gray beard. Dark gray sport coat, open white collar. | [Listen](../static/lawmakers/23/listening.mp4) | [Speak](../static/lawmakers/23/speaking.mp4) |
| 24 | [Julia Whitaker](../static/lawmakers/24/portrait.jpg) | 18–24 | Female | White, non-Hispanic | Light brown complexion, short layered chestnut hair, oval face. Blue-gray jacket, ivory shirt, simple necklace. | [Listen](../static/lawmakers/24/listening.mp4) | [Speak](../static/lawmakers/24/speaking.mp4) |
| 25 | [Nathan Satele](../static/lawmakers/25/portrait.jpg) | 55–64 | Male | Pacific Islander | Dark brown complexion, close-cut hair, fine mustache. Navy suit, subdued striped tie. | [Listen](../static/lawmakers/25/listening.mp4) | [Speak](../static/lawmakers/25/speaking.mp4) |
| 26 | [Avery Holden](../static/lawmakers/26/portrait.jpg) | 65+ | Non-binary | White, non-Hispanic | Fair complexion, silver pixie cut, visible smile lines. Teal blazer, white shell, small pearl studs. | [Listen](../static/lawmakers/26/listening.mp4) | [Speak](../static/lawmakers/26/speaking.mp4) |
| 27 | [Leon Mercer](../static/lawmakers/27/portrait.jpg) | 65+ | Male | Native American | Medium brown complexion, brushed-back white hair, strong brow. Charcoal jacket, pale blue shirt. | [Listen](../static/lawmakers/27/listening.mp4) | [Speak](../static/lawmakers/27/speaking.mp4) |
| 28 | [Anita Kaleo](../static/lawmakers/28/portrait.jpg) | 65+ | Female | Pacific Islander | Deep brown complexion, silver locs tied back, softly lined face. Navy blazer, cream collar, thin glasses. | [Listen](../static/lawmakers/28/listening.mp4) | [Speak](../static/lawmakers/28/speaking.mp4) |
| 29 | [Rafael Montalvo](../static/lawmakers/29/portrait.jpg) | 65+ | Male | Hispanic / Latino | Light olive complexion, thinning white hair, short white beard. Gray suit, muted blue tie. | [Listen](../static/lawmakers/29/listening.mp4) | [Speak](../static/lawmakers/29/speaking.mp4) |
| 30 | [Lydia Shen](../static/lawmakers/30/portrait.jpg) | 65+ | Female | Asian | Warm tan complexion, silver hair in a low bun, broad cheekbones. Dark green jacket, light gray blouse. | [Listen](../static/lawmakers/30/listening.mp4) | [Speak](../static/lawmakers/30/speaking.mp4) |

## Media and deployment

Each folder under [static/lawmakers](../static/lawmakers) contains a 1024 × 1024 JPEG and two muted 640 × 640 H.264 MP4 files. The listening clip runs for 4 seconds at 12 fps. The speaking clip runs for 38 frames at 15 fps, about 2.53 seconds. The meeting loads only the selected profile. The normal app build includes these files. The web server needs no Python packages, model weights, Replicate account or video-generation service. Live transcription, conversation and speech still use the project's OpenAI configuration.

- **Portrait generation.** The OpenAI Images API generated 30 square JPEGs with `gpt-image-2`, medium quality and JPEG quality 94. The [exact prompts](../scripts/portrait-prompts.jsonl) are stored by file name. Generating new images incurs API charges.
- **Local animation.** The [renderer](../scripts/render-lawmakers.py) combines quiet head motion from `d8.pkl`, a blink from `d2.pkl` and lip motion from `talking.pkl`. These templates ship with [LivePortrait](https://github.com/KwaiVGI/LivePortrait/tree/9b294b3d0536135442ea73cb01e6cb3ca7029dd3/assets/examples/driving). The renderer eases the end of each loop back to the starting pose. Use only the trusted templates from the pinned release.
- **Research use.** The [LivePortrait license](https://github.com/KwaiVGI/LivePortrait/blob/9b294b3d0536135442ea73cb01e6cb3ca7029dd3/LICENSE) limits the bundled InsightFace detection models to noncommercial research. Replace those detection models with appropriately licensed alternatives before using this rendering pipeline commercially.

## Re-rendering on the configured Mac

Run these commands from the `app` directory. The renderer reads the bundled stills and uses no API credits. By default it skips existing clips. This example writes a separate review copy.

```sh
export ANIMATION_HOME="$HOME/.local/share/simulacrum/animation"
source "$ANIMATION_HOME/.venv/bin/activate"
export PYTHONPATH="$ANIMATION_HOME/fast"
export PYTORCH_MPS_HIGH_WATERMARK_RATIO=0.50
export PYTORCH_MPS_LOW_WATERMARK_RATIO=0.30
python scripts/render-lawmakers.py 14 --out "$ANIMATION_HOME/review"
```

To update the library, remove `--out` and add `--replace`. Use `--only speaking` for a motion change to just one clip. For a new portrait, pass `--portraits /path/to/stills` with the two-digit JPEG filename and replace both clips together. To check all profiles and videos, run the following commands from the same environment.

```sh
node --test tests/*.test.mjs
python scripts/check-lawmakers.py
npm run check
npm run build
```

The media check decodes each clip, verifies the codec, frame count, dimensions and absence of audio, compares the opening frame to the portrait, and checks for motion and a small change across the loop boundary. Review eyes, glasses, lips and facial hair visually after changing the templates.

## Recreating the rendering environment

The following setup is for a fresh directory on Apple Silicon with `uv` and Git. It downloads the code and human models outside the app. Keep the indicated revisions for reproducible template inputs.

```sh
export ANIMATION_HOME="$HOME/.local/share/simulacrum/animation"
mkdir -p "$ANIMATION_HOME"
cd "$ANIMATION_HOME"
git clone --filter=blob:none --sparse https://github.com/KwaiVGI/LivePortrait.git
git -C LivePortrait sparse-checkout set src assets/examples/driving
git -C LivePortrait checkout 9b294b3d0536135442ea73cb01e6cb3ca7029dd3
uv venv --python 3.10 .venv
source .venv/bin/activate
grep -v '^--extra-index-url' LivePortrait/requirements_macOS.txt > LivePortrait/mac-pypi.txt
uv pip install -r LivePortrait/mac-pypi.txt huggingface-hub==0.36.2 setuptools==80.10.2 albucore==0.0.13
uv pip install imageio-ffmpeg==0.6.0
uv pip install --target fast --no-deps torch==2.14.1 torchvision==0.29.1
ln -s "$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')" .venv/bin/ffmpeg
hf download KlingTeam/LivePortrait --revision 82a4fa6735ca58432b6ce39301b4b9ee066dea47 \
    --include 'liveportrait/*.pth' 'liveportrait/*.onnx' 'insightface/*.onnx' --local-dir LivePortrait/pretrained_weights
```

The renderer splits 3D convolutions into planes to limit working memory on this Mac. On MPS it uses half precision for decoding. Set `LP_FP16=0` to use full precision or `LP_CPU=1` to render on CPU.
