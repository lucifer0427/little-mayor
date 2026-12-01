import { expect, test } from '@playwright/test';
import {
  advanceDayQuickly,
  attachErrorGuard,
  completeEveAndVote,
  completeSetup,
  drawBallotNumber,
  gotoApp,
  playMarketMinigame,
  playTruckMinigame,
  reachElectionEve,
  resolveEventModal,
} from './helpers';

test.describe('Tier 3: Cross-Feature Combinations', () => {
  test('Combination 1: Hero preset + matching policies + quiz landmark choices + Election Eve speech -> approval/voter shifts & ResultCertificate', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    // Select 小森（環保小博士）with youth/family policies: 微笑單車(4), 星空圖書館(5), 共融公園(0)
    await completeSetup(page, {
      heroName: '小森',
      candidateName: '小森市長',
      policyIndices: [4, 5, 0],
    });
    await drawBallotNumber(page);

    // Record initial approval & voter group breakdown
    const voterLine = page.getByText(/親子 \d+% ・ 長輩 \d+% ・ 青年 \d+%/);
    await expect(voterLine).toBeVisible();
    const initialVoterText = (await voterLine.textContent()) ?? '';
    const approvalChip = page.getByTitle('整體支持度');
    const initialApprovalText = (await approvalChip.textContent()) ?? '';

    // Visit two quiz landmarks on Day 1 (e.g. 幸福車站廣場 & 幸福國小校門口)
    await page.locator('.landmark-btn', { hasText: '幸福車站廣場' }).click();
    await resolveEventModal(page, 0);

    await page.locator('.landmark-btn', { hasText: '幸福國小校門口' }).click();
    await resolveEventModal(page, 0);

    // Resolve end-of-day random event to advance to Day 2
    await resolveEventModal(page, 0);
    await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();

    const updatedVoterText = (await voterLine.textContent()) ?? '';
    const updatedApprovalText = (await approvalChip.textContent()) ?? '';
    expect(updatedVoterText).not.toBe(initialVoterText);
    expect(updatedApprovalText).not.toBe(initialApprovalText);

    // Advance remaining days to Election Eve and complete speech + voting
    await reachElectionEve(page);
    await completeEveAndVote(page, 2, 0);

    // Verify ResultCertificate displays awarded title and all 3 pledged policies
    await expect(page.getByText(/榮獲稱號：「.*」/)).toBeVisible();
    await expect(page.getByRole('heading', { name: '📝 你的《選舉公報》承諾政見' })).toBeVisible();
    await expect(page.getByText('微笑單車專用道串聯全市')).toBeVisible();
    await expect(page.getByText('假日延長開放的星空圖書館')).toBeVisible();
    await expect(page.getByText('每區都有共融公園溜滑梯')).toBeVisible();

    guard.assertNoErrors();
  });

  test('Combination 2: Market Mini-game + Truck Mini-game + Rest at 競選總部 in same campaign', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, { heroName: '小陽' });
    await drawBallotNumber(page);

    const encycBtn = page.getByRole('button', { name: /📖 選舉小百科/ });
    const initialEncycText = (await encycBtn.textContent()) ?? '';

    // Day 1 Action 1: Market Mini-game (AP 2 -> 1, Energy -15, Money -2500, unlocks 'tissue')
    await page.locator('.landmark-btn', { hasText: '傳統早市' }).click();
    await playMarketMinigame(page);
    await expect(page.getByText(/今日行程（AP: 1\/2）/)).toBeVisible();

    // Day 1 Action 2: Rest at 競選總部 (AP 1 -> 0, Energy +35, Money +3000) -> triggers end-of-day event
    await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
    await resolveEventModal(page, 0);
    await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
    await expect(page.getByText(/今日行程（AP: 2\/2）/)).toBeVisible();

    // Verify 競選日報 logged the rest action
    await expect(page.getByText(/回競選總部喝珍奶休息/)).toBeVisible();

    // Day 2 Action 1: Truck Mini-game (AP 2 -> 1, unlocks 'bulletin' already unlocked)
    await page.locator('.landmark-btn', { hasText: '大街巷弄（宣傳車）' }).click();
    await playTruckMinigame(page);
    await expect(page.getByText(/今日行程（AP: 1\/2）/)).toBeVisible();

    // Verify encyclopedia unlocked count increased and poll section is live
    const updatedEncycText = (await encycBtn.textContent()) ?? '';
    expect(updatedEncycText).not.toBe(initialEncycText);
    await expect(page.getByRole('heading', { name: '📊 最新民調戰況' })).toBeVisible();
    await expect(page.getByText(/饅頭伯/)).toBeVisible();
    await expect(page.getByText(/規矩姊/)).toBeVisible();

    guard.assertNoErrors();
  });

  test('Combination 3: Audio mute toggle persists across reload and Setup/Draw/Map phases', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    // Toggle mute on Title screen
    const muteBtn = page.getByRole('button', { name: '關閉音效' });
    await expect(muteBtn).toBeVisible();
    await muteBtn.click();
    await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

    // Reload and verify mute state persists on Title screen
    await page.reload();
    await expect(page.getByRole('heading', { name: '小小市長大作戰' })).toBeVisible();
    await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

    // Transition to Setup and verify mute state persists
    await page.getByRole('button', { name: /登記參選！開始遊戲|重新登記參選/ }).click();
    await expect(page.getByRole('heading', { name: '打造你的小市長候選人' })).toBeVisible();
    await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

    // Transition to Draw and verify mute state persists
    await page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' }).click();
    await expect(page.getByRole('heading', { name: '選委會號次抽籤儀式' })).toBeVisible();
    await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

    // Complete Draw -> Map and verify HudBar mute button persists as muted
    await drawBallotNumber(page);
    await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

    // Unmute on Map and reload to verify unmuted state persists too
    await page.getByRole('button', { name: '開啟音效' }).click();
    await expect(page.getByRole('button', { name: '關閉音效' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: '關閉音效' })).toBeVisible();

    guard.assertNoErrors();
  });

  test('Combination 4: Election Bulletin + Civic Encyclopedia unlocks across Draw, Landmarks, Eve, and Voting', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, { heroName: '小海', policyIndices: [0, 1, 2] });
    await drawBallotNumber(page);

    // Check initial unlocked count after Draw (bulletin + draw = 2/11)
    const encycBtn = page.getByRole('button', { name: /📖 選舉小百科/ });
    await expect(encycBtn).toContainText('(2/11)');

    // Open Election Bulletin and verify player + rival policies
    await page.getByRole('button', { name: '📰 選舉公報' }).click();
    const bulletinDialog = page.locator('dialog[open]');
    await expect(bulletinDialog.getByRole('heading', { name: '📰 寶島幸福市・市長選舉公報' })).toBeVisible();
    await expect(bulletinDialog.getByText('每區都有共融公園溜滑梯')).toBeVisible();
    await expect(bulletinDialog.getByText('長輩共餐食堂：每天都有熱騰騰的營養午餐')).toBeVisible();
    await expect(bulletinDialog.getByText('校園通學步道改善：上學放學都有安全專屬步道')).toBeVisible();
    await bulletinDialog.getByRole('button', { name: '✖ 關閉' }).click();

    // Visit 市民電視台 (unlocks 'fakenews') -> count becomes 3/11
    await page.locator('.landmark-btn', { hasText: '市民電視台' }).click();
    await resolveEventModal(page, 0);
    await expect(encycBtn).toContainText('(3/11)');

    // Reach Election Eve (unlocks 'eve'), complete Eve (unlocks 'secretvote'), cast vote (unlocks 'counting')
    await reachElectionEve(page);
    await completeEveAndVote(page, 0, 0);

    // On ResultCertificate, open Encyclopedia and verify dynamic count >= 6/11 and unlocked entries
    await page.getByRole('button', { name: '📖 回顧《臺灣選舉小百科》' }).click();
    const encycDialog = page.locator('dialog[open]');
    await expect(encycDialog.getByRole('heading', { name: /📖 臺灣選舉小百科（[6-9]\/11|1[01]\/11）/ })).toBeVisible();
    await expect(encycDialog.getByRole('heading', { name: '🎟️ 號次抽籤與競選彩帶' })).toBeVisible();
    await expect(encycDialog.getByRole('heading', { name: '🔍 媒體識讀（查證假消息）' })).toBeVisible();
    await expect(encycDialog.getByRole('heading', { name: '🌙 選前之夜與投票日規定' })).toBeVisible();
    await expect(encycDialog.getByRole('heading', { name: '🗳️ 秘密投票與有效票' })).toBeVisible();
    await expect(encycDialog.getByRole('heading', { name: '📣 公開唱票與民主風度' })).toBeVisible();
    await encycDialog.getByRole('button', { name: '✖ 關閉' }).click();

    guard.assertNoErrors();
  });

  test('Combination 5: Mid-campaign localStorage save + reload -> resume -> complete campaign -> save cleared after result', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, { heroName: '小莓', candidateName: '小莓同學' });
    await drawBallotNumber(page);

    // Advance to Day 3
    await advanceDayQuickly(page);
    await advanceDayQuickly(page);
    await expect(page.getByText(/第 3 \/ 6 天/)).toBeVisible();

    // Verify save exists in localStorage
    const savedRaw = await page.evaluate(() => window.localStorage.getItem('little-mayor-save-v1'));
    expect(savedRaw).not.toBeNull();

    // Reload page -> Title screen should show Resume button for Day 3
    await page.reload();
    const resumeBtn = page.getByRole('button', { name: /▶️ 繼續選戰（第 3 天・小莓同學）/ });
    await expect(resumeBtn).toBeVisible();
    await resumeBtn.click();

    // Verify resumed at Day 3
    await expect(page.getByText(/第 3 \/ 6 天/)).toBeVisible();

    // Complete remaining days -> Eve -> Vote -> Result
    await reachElectionEve(page);
    await completeEveAndVote(page, 1, 0);

    // Verify save is cleared after reaching 'result'
    const clearedRaw = await page.evaluate(() => window.localStorage.getItem('little-mayor-save-v1'));
    expect(clearedRaw).toBeNull();

    // Reloading should NOT offer a resume button
    await page.reload();
    await expect(page.getByRole('button', { name: /▶️ 繼續選戰/ })).toHaveCount(0);

    guard.assertNoErrors();
  });

  test('Combination 6: Day 1 onboarding dismissal + actionLog & rival headlines after end-of-day', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, { heroName: '小陽' });
    await drawBallotNumber(page);

    // Verify Day 1 onboarding banner is visible and dismiss it
    const onboarding = page.getByLabel('新手選戰指引');
    await expect(onboarding).toBeVisible();
    await onboarding.getByRole('button', { name: '知道了！開始跑行程 ✨' }).click();
    await expect(onboarding).toBeHidden();

    // Record initial rival approvals
    const rivalBunRow = page.locator('section', { hasText: '最新民調戰況' }).getByText(/饅頭伯/);
    await expect(rivalBunRow).toBeVisible();

    // Perform an action and end Day 1
    await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
    await advanceDayQuickly(page);
    await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();

    // Expand actionLog if collapsed so all Day 1 + rival headlines are visible
    const expandBtn = page.getByRole('button', { name: /展開 \(\d+\) ▼/ });
    if (await expandBtn.isVisible()) {
      await expandBtn.click();
    }

    // Verify actionLog contains Day 2 marker, player action, and rival headlines
    const newsSection = page.locator('section', { hasText: '📰 競選日報' });
    await expect(newsSection.getByText('📅 第 2 天開始！')).toBeVisible();
    await expect(newsSection.getByText(/回競選總部喝珍奶休息/)).toBeVisible();
    await expect(newsSection.getByText(/饅頭伯|規矩姊/).first()).toBeVisible();

    guard.assertNoErrors();
  });
});
