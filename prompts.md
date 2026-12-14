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

---

# V1 홈 카드 썸네일 일러스트 배경 5종 (작업 큐 42번)

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 참조 이미지: `bg_home_mid` (사용자 승인 홈 배경 수채화 화풍 통일)
- 출력 형식: `4:3` (1152×864) → WebP (`cwebp -q 85`, `src/assets/cards/`)
- 구도 규칙: 캐릭터(몽실·무지·둥실 등) 미포함, 가운데 아래 여백 확보 (SVG 캐릭터 55~65% 합성용), 글자·숫자·로고·외부 캐릭터 유사 요소·하트 날개·무서운 그림자 금지
- 상업 이용 조건 안내: Google Antigravity / Gemini(`gemini-nano-banana-3`) 내장 이미지 생성 결과물은 Google Generative AI 이용약관 및 사용 중인 유료/워크스페이스 플랜 조건을 따르므로, 앱스토어 상업 배포 전 계정 플랜의 상업 이용 허용 조항 및 SynthID 비가시 워터마크 정책을 최종 확인 필요.

## 11. `card_story.webp` (42-1. 1화 이야기)
- **생성 시각:** 2026-12-10 17:47 KST
- **모델:** `gemini-nano-banana-3`
- **용량 / 해상도:** 75 KB / 1152×864
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Card thumbnail scene 1 (Today's Fairy Story): a dreamy pastel rainbow arching gently over fluffy marshmallow clouds and a soft sunlit meadow hill, with gentle glowing stardust sparkles floating softly in the upper sky and tiny pastel wildflowers and rounded bushes framing the far left and far right edges. Delicate thin plum outlines (#5B4558) on midground hills, clouds, and wildflowers. Calm, cozy, magical bedtime-storybook mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO people, NO fairies, NO unicorns, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Leave the entire center and lower-center grassy foreground wide open and uncluttered so an SVG character can be overlaid there.

## 12. `card_village.webp` (42-2. 마을·성)
- **생성 시각:** 2026-12-10 17:54 KST
- **모델:** `gemini-nano-banana-3`
- **용량 / 해상도:** 92 KB / 1152×864
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Card thumbnail scene 2 (Fairy Village & Castle): a whimsical, cozy pastel fairy village nestled on soft green rolling hills under a pastel sky with fluffy marshmallow clouds — featuring a cute rounded pastel fairytale castle with soft lavender-pink conical turrets in the upper-left background hill, two tiny cozy pastel cottages with rounded roofs tucked on the right hill, and soft rounded trees and tiny wildflowers along the left and right edges. Delicate thin plum outlines (#5B4558) on castle, cottages, trees, and bushes. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO people, NO fairies, NO unicorns, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Leave the entire center and lower-center grassy village square wide open and uncluttered so an SVG character can be overlaid there.

## 13. `card_coloring.webp` (42-3. 색칠)
- **생성 시각:** 2026-12-10 17:59 KST
- **모델:** `gemini-nano-banana-3`
- **용량 / 해상도:** 87 KB / 1152×864
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Card thumbnail scene 3 (Coloring Atelier): a sunny outdoor pastel art meadow under a soft rainbow-tinted sky with fluffy clouds — on the left edge sits a cute small wooden easel with a blank cream canvas and a jar of chunky pastel crayons and paintbrushes; on the right edge sits a wooden painter's palette with dabs of pastel rainbow paint (pink, buttercup, mint, sky blue, lavender) and soft pastel paint-sparkle swirls floating gently in the upper air, framed by tiny wildflowers. Delicate thin plum outlines (#5B4558) on art props, easel, palette, and flowers. Calm, cozy, creative mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO people, NO fairies, NO unicorns, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Leave the entire center and lower-center grassy clearing wide open and uncluttered so an SVG character can be overlaid there.

## 14. `card_puzzle.webp` (42-4. 퍼즐)
- **생성 시각:** 2026-12-10 18:04 KST
- **모델:** `gemini-nano-banana-3`
- **용량 / 해상도:** 96 KB / 1152×864
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Card thumbnail scene 4 (Wooden Jigsaw Puzzle Play): a sunny pastel fairy meadow under a soft pastel sky with fluffy marshmallow clouds — featuring chunky, smooth, rounded wooden jigsaw puzzle pieces in soft pastel colors (buttercup yellow, baby pink, mint green, sky blue, pale lavender) gently arranged on the left and right grassy edges, a cute empty rounded wooden puzzle tray resting on the left meadow, and a few pastel puzzle pieces floating playfully with tiny golden sparkles in the upper-left and upper-right sky, framed by soft trees and tiny wildflowers. Delicate thin plum outlines (#5B4558) on puzzle pieces, tray, trees, and flowers. Calm, cozy, playful mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO people, NO fairies, NO unicorns, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Leave the entire center and lower-center grassy clearing wide open and uncluttered so an SVG character can be overlaid there.

## 15. `card_bubble.webp` (42-5. 버블)
- **생성 시각:** 2026-12-10 18:07 KST
- **모델:** `gemini-nano-banana-3`
- **용량 / 해상도:** 87 KB / 1152×864
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic). Card thumbnail scene 5 (Soap Bubble Pop): a joyful sunlit pastel fairy meadow beside a tiny shimmering sky-blue pond on the far right, under a soft pastel blue-and-cream sky with fluffy clouds — filled with iridescent translucent pastel soap bubbles of different sizes floating gently around the upper sky, left, and right edges with soft rainbow highlights and tiny golden sparkles; a cute pastel bubble wand and little glass bubble bottle resting on the grass at the far left edge, framed by tiny wildflowers. Delicate thin plum outlines (#5B4558) on props, bushes, trees, and flowers. Calm, cozy, dreamy mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO people, NO fairies, NO unicorns, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Leave the entire center and lower-center grassy clearing wide open and uncluttered so an SVG character can be overlaid there.

---

# 구름 빵집 배경 원경·중경 2종 (작업 큐 56번, 48번용)

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 스타일: 18.6 기본 프롬프트 틀 + 홈 배경 수채화 화풍 ('몽글 스티커북')
- 출력 형식: `16:9` (1344×756) → WebP (`cwebp -q 85`, `src/assets/backgrounds/`)
- 구도 규칙: 캐릭터·사람·동물·글자·숫자·로고·간판 텍스트 없음, 가운데 아래 카운터 앞/위 여백 확보 (SVG 재료·캐릭터 자리)

## 16. `bg_bakery_far.webp` (56-1. 구름 빵집 원경 — 창밖 무지개 하늘)
- **생성 시각:** 2026-12-11 11:35 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_far`
- **용량 / 해상도:** 30 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and dreamy color palette as the reference image ("Fluffy Stickerbook" aesthetic). Distant far-background layer seen outside a cozy sky-cloud bakery window: gentle pastel rainbow arching softly across a warm morning sky transitioning from creamy butter-peach (#FFF5E8) to baby blue (#D9EEFF) and pale lavender (#EAE2FF), surrounded by thick fluffy marshmallow cloud banks floating high in the sky with tiny soft golden morning sparkles. Soft watercolor and gouache texture, dreamy atmospheric blur, NO outlines at all (lineless far background). Calm, cozy, warm fairytale mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO buildings, NO window frames yet, NO harsh shadows, NO wings, NO hearts. Leave the lower portion airy and soft for midground bakery interior overlay.

## 17. `bg_bakery_mid.webp` (56-2. 구름 빵집 중경 — 오븐·진열대·카운터)
- **생성 시각:** 2026-12-11 11:36 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_bedroom_morning`, `bg_bakery_far`
- **용량 / 해상도:** 116 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference images ("Fluffy Stickerbook" aesthetic). Cozy cloud-top fairytale bakery interior (midground): warm cream-butter pastel walls and soft pale wooden ceiling beams; in the upper-center back wall, a wide arched bakery window with sheer pastel curtains looking out onto the soft rainbow sky and fluffy clouds from the second reference image; on the left side, a cute rounded cream-and-peach clay brick baking oven glowing gently with warm golden-amber light inside and a wooden baker's peel leaning beside it; on the right side, cozy wooden bakery display shelves holding small pastel cloud-shaped buns, rounded croissants, and pastel cupcakes; across the lower foreground, a clean, wide, smooth warm-wood bakery counter. Delicate thin plum outlines (#5B4558) on oven, shelves, window frame, and counter. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO people, NO text, NO letters, NO numbers, NO price tags, NO signs, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Keep the entire center-lower counter surface and open space in front of the counter completely empty and uncluttered so SVG baking ingredients and characters can be placed there.

---

# 무지개 목욕탕 배경 원경·중경 2종 (작업 큐 60번, docs/scenarios-v2.md §2)

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 스타일: 빵집(`bg_bakery_far`/`bg_bakery_mid`)과 동일한 수채화 톤·실내 구도 ('몽글 스티커북')
- 출력 형식: `16:9` (1344×756) → WebP (`cwebp -q 85`, `src/assets/backgrounds/`)
- 구도 규칙: 왼쪽 욕조·가운데 아치 창문·오른쪽 수건 선반·앞쪽 타일 바닥 넓게 비움, 캐릭터·오리·사람·글자·숫자·로고 없음

## 18. `bg_bath_far.webp` (60-1. 무지개 목욕탕 원경 — 창밖 무지개 하늘)
- **생성 시각:** 2026-12-11 11:57 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_bakery_far`
- **용량 / 해상도:** 35 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and dreamy color palette as the reference image ("Fluffy Stickerbook" aesthetic). Distant far-background layer seen outside a cozy sky-cloud rainbow bathhouse window: soft pastel rainbow arching gently across a fresh morning pastel sky transitioning from warm cream-mint (#F2FAF8) and baby blue (#D9EEFF) to pale lavender (#EAE2FF), surrounded by fluffy steamy marshmallow cloud banks and a few very faint, dreamy translucent pastel mist-sparkles floating in the sky. Soft watercolor and gouache texture, dreamy atmospheric blur, NO outlines at all (lineless far background). Calm, cozy, soothing spa-storybook mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO window frames yet, NO harsh shadows, NO wings, NO hearts. Leave the lower portion airy and soft for midground bathhouse interior overlay.

## 19. `bg_bath_mid.webp` (60-2. 무지개 목욕탕 중경 — 욕조·창·수건 선반·타일 바닥)
- **생성 시각:** 2026-12-11 12:02 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_bakery_mid`, `bg_bath_far`
- **용량 / 해상도:** 94 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style, cozy room composition, wooden ceiling beams, and delicate plum-colored outlines (#5B4558) as the first reference image ("Fluffy Stickerbook" aesthetic). Cozy cloud-top fairytale rainbow bathhouse interior (midground): soft cream-mint and warm ivory pastel tiled walls; in the center back wall, a wide arched window with sheer pastel curtains looking out onto the soft rainbow sky and fluffy clouds from the second reference image; on the left side, a cute rounded cream-white porcelain clawfoot bathtub with a soft brass faucet (filled with calm pale sky-blue water, NO rubber ducks, NO characters inside); on the right side, a cozy rounded wooden towel shelf neatly stacked with folded fluffy pastel towels (peach, buttercup, mint, lavender) and a couple of plain pastel soap bottles (NO labels or text); across the entire front foreground, a clean, wide, open warm pastel ceramic tile floor. Delicate thin plum outlines (#5B4558) on bathtub, window frame, towel shelf, and floor tiles. Calm, cozy, safe mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO ducks, NO people, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Keep the center and front tile floor wide open and uncluttered so interactive SVG characters, shower, and bath toys can be placed there.

---

# 꽃밭 소풍 배경 원경·중경 2종 (작업 큐 61번, docs/scenarios-v2.md §3)

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 스타일: 홈 배경(`bg_home_far`/`bg_home_mid`)과 동일한 수채화 화풍 ('몽글 스티커북')
- 출력 형식: `16:9` (1344×756) → WebP (`cwebp -q 85`, `src/assets/backgrounds/`)
- 구도 규칙: 양옆 과일나무·꽃덤불, 가운데 아래 돗자리 자리 넓게 비움, 캐릭터·사람·돗자리·글자·숫자·로고 없음

## 20. `bg_picnic_far.webp` (61-1. 꽃밭 소풍 원경)
- **생성 시각:** 2026-12-11 12:08 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_far`
- **용량 / 해상도:** 38 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and dreamy color palette as the reference image ("Fluffy Stickerbook" aesthetic). Distant far-background layer for a sunny flower-meadow picnic: warm bright pastel spring sky transitioning from creamy butter-sunlight (#FFF6E2) near the horizon to soft baby blue (#D9EEFF) above, with fluffy white marshmallow clouds drifting gently and very distant rolling pastel sage-green and pale lavender hills softly blurred on the horizon, dotted with tiny faint pastel blossom hints in the far distance. Soft watercolor and gouache texture, dreamy atmospheric blur, NO outlines at all (lineless far background). Calm, cozy, cheerful spring picnic mood for toddlers aged 3-5. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO characters, NO animals, NO people, NO harsh shadows, NO wings, NO hearts. Leave the lower foreground open and bright for midground picnic meadow overlay.

## 21. `bg_picnic_mid.webp` (61-2. 꽃밭 소풍 중경 — 과일나무·돗자리 자리 비움)
- **생성 시각:** 2026-12-11 12:10 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid`, `bg_picnic_far`
- **용량 / 해상도:** 92 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate plum-colored outlines (#5B4558) as the reference images ("Fluffy Stickerbook" aesthetic). Sunny flower-meadow picnic landscape (midground): warm spring pastel sky with fluffy clouds and blurry lineless distant flower hills from the second reference image; framing the far left and far right edges are lush, whimsical rounded fruit trees bearing cute pastel fruits (soft blush peaches, pale butter-pears, rosy little apples) among fluffy mint-green foliage, soft blooming wildflower bushes (daisy pink, buttercup yellow, lavender, baby blue), and tiny meadow flowers along the side borders. Delicate thin plum outlines (#5B4558) on fruit trees, fruits, bushes, and wildflowers. Calm, cozy, cheerful picnic mood for toddlers aged 3-5. Strictly NO picnic blanket/mat yet, NO picnic basket, NO food on the ground, NO characters, NO animals, NO people, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts. Keep the entire center and lower-center sunny flat grassy clearing completely empty and uncluttered so an interactive SVG picnic mat, food, and characters can be placed there.


---

# 무지개 목욕탕 중경 v2 — 4:3 아이패드 안전 구도 재구성 (작업 큐 69번)

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 스타일: `bg_bath_mid.webp`·`bg_home_mid.webp`와 동일한 저자극 파스텔 수채화 동화 톤 ('몽글 스티커북', `#5B4558` 옅은 자두색 외곽선)
- 출력 형식: `16:9` (1344×756) → WebP (`cwebp -q 85`, `src/assets/backgrounds/`)
- 구도 규칙: 큰 욕조 가운데 아래(가로 ~33~67%, 세로 ~56~90%), 아치 창문 위쪽 가운데, 수건 선반 오른쪽 80% 안쪽(가로 ~68~79%), 양쪽 12%는 잘려도 되는 배경 타일만 배치, 욕조 물 위 비움(둥실이 자리), 캐릭터·오리·글자 없음

## 22. `bg_bath_mid_v2.webp` (69. 무지개 목욕탕 중경 v2)
- **생성 시각:** 2026-12-11 13:59 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_bath_mid`
- **용량 / 해상도:** 80 KB / 1344×756
- **워터마크 검사:** 통과 (육안 `read_file` 확인 완료 — 보이는 워터마크 없음)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style ("Fluffy Stickerbook" aesthetic), warm pale wooden ceiling beams, soft cream-mint pastel tiled walls, warm ivory-peach ceramic tile floor, and delicate thin plum-colored outlines (#5B4558) as the reference image, RECOMPOSE this cozy cloud-top fairytale rainbow bathhouse interior with a centered 4:3-safe layout: 1) Place the large, cute, rounded cream-white porcelain clawfoot bathtub squarely in the LOWER-CENTER of the frame (spanning roughly 35% to 65% horizontally and 50% to 85% vertically), seen from a gentle front-facing perspective, with a small soft brass faucet tucked neatly at the side rim; fill the bathtub with calm, flat, pale sky-blue water and keep the ENTIRE space above and on the water surface completely empty and open (NO rubber ducks, NO floating toys, NO foam mounds, NO characters). 2) Keep the wide arched window with sheer pastel curtains centered in the UPPER-CENTER back wall directly above the bathtub, looking out onto a soft pastel rainbow and fluffy white clouds. 3) Move the rounded wooden towel shelf (neatly stacked with folded pastel towels in peach, buttercup, mint, lavender and plain unlabeled pastel soap bottles) INWARD on the right wall so it sits comfortably inside the 68% to 80% horizontal zone — well away from the right edge. 4) Keep BOTH the far-left 12% margin (0-12%) and far-right 12% margin (88-100%) strictly simple, empty background wall tiles and floor tiles only so they can be safely cropped on a 4:3 iPad screen without cutting off any furniture. Calm, cozy, low-stimulation mood for toddlers aged 3-5. Strictly NO characters, NO animals, NO ducks, NO people, NO text, NO letters, NO numbers, NO labels, NO logos, NO watermarks, NO harsh shadows, NO wings, NO hearts.


---

# 루마 캐릭터 그림 v0 — 기쁜 표정 · 놀란 표정 2종 (작업 큐 70번, docs/game-bible-v1.md §3·§15)

- 공통 모델: `gemini-nano-banana-3` (Antigravity 내장 `generate_image`)
- 공통 스타일: `bg_home_mid.webp`와 동일한 저자극 파스텔 수채화 동화 톤 ('몽글 스티커북', `#5B4558` 옅은 자두색 외곽선), 노란 아기 별(둥근 다섯 꼭지, 분홍 볼 터치), 글자·숫자·로고·워터마크·타사 캐릭터 요소 없음
- 출력 형식: `1:1` (1024×1024 순백 배경 생성) → Python flood-fill + 2px 경계 white-halo 제거 알파 추출 → 동일 union 정사각형 크롭(738×738) + Lanczos 512×512 → 투명 WebP (`cwebp -q 85 -alpha_q 100`, `src/assets/characters/`)

## 23. `luma_happy.webp` (70-1. 루마 기쁜 표정)
- **생성 시각:** 2026-12-14 10:00 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `bg_home_mid.webp`
- **용량 / 해상도:** 21.3 KB / 512×512 (투명 알파 채널 포함 WebP)
- **워터마크·투명도 검사:** 통과 (육안 `read_file` 확인 완료 — 보이는 워터마크 없음, 밤하늘 `#3E3A6B` 합성 프리뷰에서 외곽선 흰 띠 없음 확인)
- **프롬프트:**
  > Using the exact same soft pastel watercolor storybook art style and delicate thin plum-colored outlines (#5B4558) as the reference image ("Fluffy Stickerbook" aesthetic for toddlers aged 3-5), illustrate a single isolated character sprite of "Luma", an adorable original yellow baby star character, on a 100% pure solid flat white background (#FFFFFF). Character design: a plump, chubby, soft five-pointed baby star with very rounded, marshmallow-soft blunt tips (no sharp points at all). Soft warm pastel buttercup-yellow watercolor fill (#FFE885 to #FFF5B8) with gentle hand-painted watercolor texture inside the body, outlined cleanly and continuously with a delicate soft plum-brown line (#5B4558). Happy expression: cheerful curved happy smiling eyes (gentle upward crescent arcs), soft rosy pastel-pink watercolor blush spots on both cheeks, and a sweet joyful open little smile in the center of the face. Composition: front-facing, centered cleanly in the 1:1 square with generous empty pure white margin all around (character takes about 65% of the frame). Background MUST be 100% pure flat solid white (#FFFFFF) with NO paper texture on the white background, NO outer glow, NO drop shadow, NO floating sparkles or dots outside the star outline, NO scenery. Strictly NO arms, NO legs, NO wings, NO hearts, NO hats, NO accessories, NO text, NO letters, NO numbers, NO logos, NO watermarks, NO copyrighted character features.

## 24. `luma_surprised.webp` (70-2. 루마 놀란 표정)
- **생성 시각:** 2026-12-14 10:01 KST
- **모델:** `gemini-nano-banana-3`
- **참조 이미지:** `luma_happy` (동일 체형·색상·외곽선 유지, 표정만 변경)
- **용량 / 해상도:** 21.7 KB / 512×512 (투명 알파 채널 포함 WebP)
- **워터마크·투명도 검사:** 통과 (육안 `read_file` 확인 완료 — 보이는 워터마크 없음, 밤하늘 `#3E3A6B` 합성 프리뷰에서 외곽선 흰 띠 없음·동일 바운딩 박스 정렬 확인)
- **프롬프트:**
  > Edit the reference image to keep the EXACT same chubby rounded five-pointed yellow baby star character ("Luma"), EXACT same body silhouette, EXACT same size, position, soft pastel buttercup-yellow watercolor shading, delicate thin plum-colored outline (#5B4558), soft rosy pink watercolor blush cheeks, and 100% pure solid flat white background (#FFFFFF) — changing ONLY the facial expression from happy to an adorable, gentle surprised/curious expression ("Ooh!"). New facial expression: two cute wide-open round dark plum-brown eyes with tiny soft white sparkle catchlights inside (innocent, curious, wide-eyed wonder — NOT scared or stressed), and a tiny cute round "o"-shaped open mouth in the center between the rosy pink cheeks. Keep the 100% pure solid flat white background (#FFFFFF) completely clean with NO drop shadow, NO outer glow, NO floating sparkles or dots outside the star outline, NO scenery. Strictly NO text, NO letters, NO numbers, NO logos, NO watermarks, NO wings, NO hearts, NO arms, NO legs, NO accessories.
