# B4 다시. 앱스토어 설명문·개인정보 처리방침 초안

> Claude 기획 QA 반려 수정본 (2026-12-14). **초안 — 외부 게시 금지, #기획 검토용.**
> 고친 점: ① "음성을 받지 않습니다" 삭제 — 부모 녹음 기능이 있다(마이크 권한, 기기 안 IndexedDB 저장). 놀이 기록(기기 안)과 지우는 방법 명시. ② "계정 없음/결제 확인 필요"를 12-14 결정(구독 + 평생 이용권, 나중에 부모 로그인)으로 교체. 외부 전송 없음은 코드로 확인됨(QA).
> 원칙: 영어 효과 약속·과장 금지. 실제 구현과 다르면 게시 전에 고칠 것. 아이 화면에는 가격·잠금·결제 표시 없음, 결제는 부모 영역에서만.

## 1. 한국어 설명문

제목: 루마 플레이룸: 몽실 마을
부제: 2~5세 놀이, 영어 한두 단어

구름 위 몽실 마을에 영어만 하는 아기 별 루마가 떨어졌어요. 분홍 구름 요정 몽실과 함께 마을 친구들을 도우며 하루를 보내요.

아침 인사를 하고, 친구의 부탁을 듣고, 빵집·목욕탕·꽃밭 같은 장소에서 놀아요. 루마는 몽실 머리 위에 붙어 다니며 영어 한두 단어로 말해요. 놀이 속에 영어 단어가 자연스럽게 섞여 있어요.

실패, 점수, 타이머, 순위가 없어요. 틀렸다고 표시하지 않고 서두르게 하지 않아요. 하루를 놀고 나면 몽실이 하품을 하고, 잠자리에 들고, 밤하늘에 별이 하나 켜져요.

부모님께
- 대상: 2~5세, 광고 없음
- 부모 목소리 녹음: 부모 영역에서만 녹음할 수 있고, 녹음은 기기 안에만 저장돼요. 외부로 보내지 않아요
- 놀이 기록은 기기 안에만 저장돼요. 부모 영역에서 지울 수 있어요
- 구독과 평생 이용권이 있어요. 결제는 부모 영역에서만 이뤄지고, 아이 화면에는 가격이나 잠금이 보이지 않아요
- 한 번의 놀이는 약 10~15분 흐름이에요

영어 학습 효과를 약속하는 앱이 아니에요. 친구들과 노는 동안 영어 단어 소리를 곁에서 듣는 경험을 담았어요.

## 2. English

Title: Luma Playroom: Cloud Village
Subtitle: Calm play for ages 2-5

A baby star named Luma, who speaks only English, has landed in Mongsil Village above the clouds. With Mongsil, a pink cloud fairy, your child spends a day helping friends in the village.

Say good morning, listen to a friend's request, and play in places like a bakery, a bathhouse, and a flower field. Luma rides on Mongsil's head and speaks in one or two English words at a time.

No failure, no score, no timer, no ranking. Nothing is marked wrong, and nothing hurries your child. At the end of the day, Mongsil yawns, goes to bed, and one star lights up in the night sky.

For parents
- Ages 2-5, no ads
- Parent voice recording happens only in the parent area and stays on the device. It is never sent anywhere
- Play records stay on the device and can be deleted in the parent area
- A subscription and a lifetime pass are available. Purchases happen only in the parent area; no prices or locks appear on child screens
- One day of play flows for about 10-15 minutes

This app does not promise English learning results.

## 3. 개인정보 처리방침 초안

시행일: [게시일] / 운영자: [이름/상호] / 문의: [이메일]

**1. 한눈에 보기**
루마 플레이룸은 2~5세 놀이 앱입니다. 광고가 없고, 아이 정보를 운영자 서버로 수집·전송하지 않습니다. 부모 녹음과 놀이 기록은 기기 안에만 저장됩니다.

**2. 부모 목소리 녹음 (마이크)**
- 부모 영역에서 부모가 직접 녹음할 때만 마이크 권한을 요청합니다. 아이 화면에서는 녹음할 수 없습니다.
- 녹음 파일은 기기 안 저장 공간(IndexedDB)에만 저장되며, 외부로 전송되지 않습니다. 운영자는 녹음을 들을 수 없습니다.
- 녹음은 부모 영역에서 언제든 다시 녹음하거나 지울 수 있습니다. 앱을 삭제하면 녹음도 함께 삭제됩니다.
- 마이크 권한을 허용하지 않아도 앱의 다른 놀이는 그대로 이용할 수 있습니다. [확인 필요: 권한 거부 시 기본 음성 재생 확인]

**3. 놀이 기록 (기기 안 저장)**
- 놀이 진행, 장소 불빛, 부탁 단계 같은 기록은 기기 안에만 저장됩니다. 외부 전송이 없습니다(코드 확인).
- 지우는 방법: 부모 영역의 기록 지우기에서 삭제할 수 있습니다. 앱을 삭제해도 함께 삭제됩니다.
- 기기 자체 백업(iCloud/Google 백업)에 포함되는지는 기기·계정 설정에 따릅니다. [확인 필요: 백업 포함 여부]

**4. 수집하지 않는 것**
이름, 생년월일, 연락처, 사진, 위치 정보를 묻거나 받지 않습니다. 광고 식별자와 분석·추적 도구를 사용하지 않습니다. [확인 필요: 최종 빌드 SDK 목록 대조]

**5. 결제 — 구독과 평생 이용권**
- 구독과 평생 이용권(전체 해제)을 함께 제공합니다. 결제는 부모 영역에서만, 앱스토어 결제 시스템으로 이뤄집니다.
- 결제 정보(카드 등)는 앱스토어가 처리하며 운영자가 받지 않습니다. 구독 해지·환불은 각 스토어 정책을 따릅니다.
- 아이 화면에는 가격, 잠금, 구매 권유가 표시되지 않습니다.
- [확인 필요: 가격, 체험 기간, 복원 방법 확정 후 문구 추가]

**6. 부모 계정 (나중에 도입)**
- 현재는 계정 없이 이용할 수 있습니다. 나중에 부모 로그인이 도입되면, 그때 수집 항목과 목적을 이 방침에 먼저 반영하고 알립니다.
- 부모 계정이 생겨도 아이 정보 수집으로 확대하지 않는 것을 원칙으로 합니다. [확인 필요: 도입 시점·수집 항목]

**7. 만 14세 미만 아동**
이 앱은 만 14세 미만 아동이 사용합니다. 운영자는 아동 개인정보를 수집하지 않으며, 부모 녹음·놀이 기록은 기기 안에만 둡니다. [확인 필요: B5 결론·법률 검토 후 확정]

**8. 권리와 삭제**
운영자가 보유한 개인정보가 없어 열람·정정 요청 대상이 없습니다. 기기 안 녹음과 기록은 부모 영역에서 직접 지울 수 있고, 앱 삭제로도 지워집니다.

**9. 방침 변경**
기능이 바뀌어 처리 방식이 달라지면 변경 전에 이 방침을 고치고 시행일을 밝혀 알립니다. 수집·전송·계정 기능 추가 시 먼저 반영합니다.

## 4. 게시 전 확인
- [ ] 상표 중복 확인 (KIPRIS/USPTO/App Store)
- [ ] 최종 빌드 SDK·네트워크 점검 (전송 없음 유지)
- [ ] 구독·평생 가격/체험/복원 확정, 스토어 문구 반영
- [ ] 부모 계정 도입 시점과 방침 개정 절차
- [ ] 운영자·문의·시행일, 스토어 글자 수·연령 등급
