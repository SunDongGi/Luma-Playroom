# Luma Playroom 배경 일러스트 프롬프트 로그

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 스타일: 디자인 시스템 v1 '몽글 스티커북' (저자극 파스텔 수채화 동화 톤, 원경 무외곽선, 중경 자두색 `#5B4558` 옅은 외곽선, 글자·캐릭터·로고·하트 날개·무서운 그림자 없음, 전경 중앙 하단 캐릭터 공간 비움)
- 출력 형식: `16:9` → WebP (`cwebp -q 85`, `src/assets/backgrounds/`)

---

## 1. `bg_home_far.webp` (① 홈 원경)
- **생성 시각:** 2026-12-10 16:47 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** 없음 (기준 스타일 마스터)
- **용량 / 해상도:** 32 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Children's picture book background illustration in a soft, low-stimulation pastel storybook style ("Fluffy Stickerbook" aesthetic). Distant far-background layer only: gentle pastel rainbow sky transitioning from warm cream peach (#FFF5E8) to soft baby blue (#D9EEFF) and pale lavender (#EAE2FF), with fluffy marshmallow clouds floating softly and very distant rolling pastel hills in soft mint and pale lilac on the horizon. Soft watercolor and gouache texture, dreamy atmospheric blur, NO outlines at all (lineless far background). Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Leave the lower foreground open and airy for characters and foreground layers.

## 2. `bg_home_mid.webp` (② 홈 중경)
- **생성 시각:** 2026-12-10 16:54 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_far`
- **용량 / 해상도:** 76 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and color palette as the reference image ("Fluffy Stickerbook" aesthetic). Midground landscape layer for a cozy cloud-fairy home meadow: gentle rounded pastel green hills on the left and right, soft fluffy cloud-shaped bushes, tiny pastel wildflowers (buttercup yellow, baby pink, soft lavender), and a couple of whimsical rounded pastel trees framing the far left and far right edges, with a soft warm pastel sky blending smoothly at the top. Delicate, soft thin plum-colored outlines (#5B4558) on midground hills, bushes, and trees for a gentle stickerbook look. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Keep the center and lower-center grassy clearing completely open and uncluttered so characters can stand there.

## 3. `bg_ep01_s1_gray_meadow.webp` (③ 1화 1단계 회색 풀밭 — 색 빠진 버전)
- **생성 시각:** 2026-12-10 16:57 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`
- **용량 / 해상도:** 77 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft watercolor storybook art style and delicate plum-gray outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Episode 1 Scene 1: a gentle desaturated, color-drained misty meadow before colors return. Soft warm light-gray and pale silvery-cream watercolor tones (almost monochrome soft gray, NOT dark or scary, still cozy and gentle for toddlers). Soft cloudy pale gray sky with no rainbow, distant misty gray hills without outlines, soft rounded gray-tinted bushes, sleeping uncolored little wildflowers and rounded trees on the far left and right edges with delicate muted plum-gray outlines (#5B4558). Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO scary shadows, NO wings, NO hearts. Keep the center and lower-center meadow floor completely open and flat so a character can stand there.

## 4. `bg_ep01_s2_village_color.webp` (④-1 1화 2단계 마을 파노라마 — 컬러판)
- **생성 시각:** 2026-12-10 16:58 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`
- **용량 / 해상도:** 110 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Episode 1 Scene 2 panoramic fairy village landscape in full gentle pastel colors: three distinct cozy landmarks arranged smoothly left-to-right across a wide vista — on the left, a fluffy marshmallow cloud hill with a cozy pastel cottage silhouette; in the center-left to center, a blooming pastel wildflower meadow; on the right, a calm shimmering pastel sky-blue pond/lake with smooth rounded pebbles and soft reeds. Soft pastel morning sky with fluffy clouds and blurry lineless distant hills in the far background, while the midground village elements have delicate thin plum outlines (#5B4558). Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Leave the lower foreground path open and clear so characters can stand and walk across.

## 5. `bg_ep01_s2_village_gray.webp` (④-2 1화 2단계 마을 파노라마 — 회색판)
- **생성 시각:** 2026-12-10 17:00 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_ep01_s2_village_color` (동일 구도 채도 제거)
- **용량 / 해상도:** 114 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Edit the reference image to keep the EXACT same layout, cottage, trees, flower meadow, pond, hills, clouds, and delicate plum-gray outlines (#5B4558), but gently drain all the colors into a soft, warm light-gray and pale silvery-cream monochrome watercolor version (colorless before the fairy restores colors). Keep it bright, airy, cozy, and gentle for toddlers aged 3-5 — NOT dark or scary. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Keep the lower foreground path open and clear.

## 6. `bg_ep01_s4_flower_field.webp` (⑤ 1화 4단계 꽃밭)
- **생성 시각:** 2026-12-10 17:02 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`
- **용량 / 해상도:** 119 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Episode 1 Scene 4: a sunlit pastel flower field meadow full of gentle blooming wildflowers (soft pink daisies, buttercup yellow blossoms, baby blue forget-me-nots, pale lavender tulips) arranged along soft curved rolling mounds on the left, right, and mid-back, with fluffy marshmallow clouds and soft pastel sunlit sky above, blurry lineless distant hills in the far background, and delicate plum outlines (#5B4558) on midground flowers, bushes, and grass tufts. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Keep the center and lower-center soft meadow patch open and uncluttered so characters and interactive flower props can be placed there.

## 7. `bg_ep01_s5_sunset_hill.webp` (⑥ 1화 5단계 노을 언덕)
- **생성 시각:** 2026-12-10 17:04 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`
- **용량 / 해상도:** 88 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Episode 1 Scene 5: a warm, gentle pastel sunset hill for building a cozy house. Soft golden-hour sunset sky transitioning from warm apricot peach (#FFB48A) and creamy butter yellow near the horizon to blush pink and soft twilight lavender at the top, with fluffy marshmallow clouds tinted warm rose and cream, and a couple of tiny early-evening sparkles in the upper sky. Blurry lineless distant rolling hills in warm mauve and dusk-sage; midground grassy hill crest with soft rounded bushes, a cozy rounded tree on the far left edge, tiny wildflowers and soft grass tufts with delicate thin plum outlines (#5B4558). Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO houses yet, NO harsh dark shadows, NO wings, NO hearts. Keep the wide grassy hilltop center and lower-center completely open and flat so a house can be built and characters can stand there.

## 8. `bg_bedroom_morning.webp` (⑦-1 침실 — 2화 s1·s2 아침)
- **생성 시각:** 2026-12-10 17:07 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`
- **용량 / 해상도:** 117 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Cozy fairy cottage bedroom interior in warm gentle morning sunlight (#FFE9B8): soft cream-peach pastel walls, a rounded arched window in the center-back showing bright morning pastel sky and fluffy clouds outside with soft sheer curtains, a cute rounded wooden toddler bed with a fluffy pastel quilt and cloud pillow on the left side, a small round bedside table with a tiny star-shaped nightlamp (switched off in daylight) beside the bed, a cozy round woven pastel rug on the warm pale wooden floor, and a small rounded shelf with tiny potted plant and pastel blocks on the far right. Delicate thin plum outlines (#5B4558) on furniture and room details. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Keep the center-right floor rug area open and uncluttered so characters can stand or sit there.

## 9. `bg_bedroom_night.webp` (⑦-2 침실 — 1화 6단계 밤)
- **생성 시각:** 2026-12-10 17:11 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_bedroom_morning` (동일 배치, 밤 조명만 변경)
- **용량 / 해상도:** 132 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Edit the reference image to keep the EXACT same bedroom layout, wooden beams, arched window, curtains, flowerpots, wooden toddler bed, cloud pillow, pastel patchwork quilt, round rug, shelf with plant and blocks, and delicate plum outlines (#5B4558), changing ONLY the lighting and time of day to a cozy, peaceful bedtime night scene. Outside the arched window, show a gentle dreamy indigo-lavender night sky (#3E3A6B) with a soft glowing crescent moon, twinkling tiny stars, and fluffy night clouds. Inside the room, bathe everything in soft soothing moonlight-lavender and warm cozy bedtime shadows (NOT dark or scary, very comforting for toddlers aged 3-5), with the star-shaped bedside lamp glowing warmly in soft buttercup-amber light casting a gentle golden halo near the bed. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO scary shadows, NO wings, NO hearts. Keep the center-right floor area open.

## 10. `bg_garden_morning.webp` (⑧ 2화 정원 아침)
- **생성 시각:** 2026-12-10 17:12 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`
- **용량 / 해상도:** 92 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Episode 2 morning garden scene (`bg_garden_morning`): a cozy pastel cottage garden bathed in fresh golden-cream morning sunlight (#FFE9B8). Soft morning sky with fluffy white marshmallow clouds and blurry lineless distant pastel hills; in the midground, a low cute rounded cream-wood garden picket fence curving gently across the back, soft leafy pastel bushes and blooming morning flowers (peach, buttercup, mint, lavender) framing the left and right edges, a tiny curved stepping-stone path and soft rich warm-beige garden soil patch in the gentle sunny lawn. Delicate thin plum outlines (#5B4558) on the fence, bushes, flowers, and garden details. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Keep the center and lower-center sunny garden patch open and clear for planting interactive sprouts and characters to stand.
