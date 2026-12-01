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
  resolveEventModal,
} from './helpers';

test.describe('Tier 4: Real-World Application Scenarios', () => {
  test('Scenario 1: Full 6-day active campaign with 小陽 (landmarks, 競選總部, quiz events, Eve, secret ballot, counting, ResultCertificate)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, {
      heroName: '小陽',
      candidateName: '小陽隊長',
      policyIndices: [2, 3, 0],
    });
    await drawBallotNumber(page);

    // Day 1: 媽祖廟口大埕 + 幸福國小校門口 -> advances to Day 2
    await expect(page.getByText(/第 1 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '媽祖廟口大埕' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '幸福國小校門口' }).click();
    await resolveEventModal(page, 0);

    // Day 2: 市民電視台 + 競選總部（喝珍奶休息） -> end-of-day event
    await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '市民電視台' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
    await resolveEventModal(page, 0);

    // Day 3: 幸福車站廣場 + 寶島觀光夜市 -> advances to Day 4
    await expect(page.getByText(/第 3 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '幸福車站廣場' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '寶島觀光夜市' }).click();
    await resolveEventModal(page, 0);

    // Day 4: 媽祖廟口大埕 + 競選總部（喝珍奶休息） -> end-of-day event
    await expect(page.getByText(/第 4 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '媽祖廟口大埕' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
    await resolveEventModal(page, 0);

    // Day 5: 幸福國小校門口 + 寶島觀光夜市 -> advances to Day 6
    await expect(page.getByText(/第 5 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '幸福國小校門口' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '寶島觀光夜市' }).click();
    await resolveEventModal(page, 0);

    // Day 6: 幸福車站廣場 + 市民電視台 -> Election Eve
    await expect(page.getByText(/第 6 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '幸福車站廣場' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '市民電視台' }).click();
    await resolveEventModal(page, 0);

    // Election Eve + VotingBooth + VoteCounting -> ResultCertificate
    await completeEveAndVote(page, 0, 0);
    await expect(page.getByRole('heading', { name: '📊 市長選舉最終得票統計' })).toBeVisible();
    await expect(page.getByText(/小陽隊長（你）/)).toBeVisible();
    await expect(page.getByText(/榮獲稱號：「.*」/)).toBeVisible();

    guard.assertNoErrors();
  });

  test('Scenario 2: Full 6-day campaign with 小森 (environmental policies + MarketMinigame + quiz events -> VoteCounting -> ResultCertificate)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, {
      heroName: '小森',
      candidateName: '小森博士',
      policyIndices: [3, 4, 5],
    });
    await drawBallotNumber(page);

    // Day 1: MarketMinigame + 幸福車站廣場 -> advances to Day 2
    await expect(page.getByText(/第 1 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '傳統早市' }).click();
    await playMarketMinigame(page);
    await page.locator('.landmark-btn', { hasText: '幸福車站廣場' }).click();
    await resolveEventModal(page, 0);

    // Day 2: 市民電視台 + 競選總部 -> end-of-day event
    await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '市民電視台' }).click();
    await resolveEventModal(page, 0);
    await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
    await resolveEventModal(page, 0);

    // Days 3–6: quiz events & advancing
    for (let day = 3; day <= 6; day++) {
      await expect(page.getByText(new RegExp(`第 ${day} \\/ 6 天`))).toBeVisible();
      await page.locator('.landmark-btn', { hasText: '幸福國小校門口' }).click();
      await resolveEventModal(page, 0);
      await advanceDayQuickly(page);
    }

    await completeEveAndVote(page, 1, 0);
    await expect(page.getByText(/小森博士（你）/)).toBeVisible();
    await expect(page.getByText('微笑單車專用道串聯全市')).toBeVisible();
    await expect(page.getByText('乾淨明亮的環保夜市')).toBeVisible();

    guard.assertNoErrors();
  });

  test('Scenario 3: Full 6-day campaign with 小海 (infrastructure policies + TruckMinigame + rest -> ElectionEve -> VotingBooth -> ResultCertificate)', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, {
      heroName: '小海',
      candidateName: '小海建築師',
      policyIndices: [0, 1, 2],
    });
    await drawBallotNumber(page);

    // Day 1: TruckMinigame + Rest at 競選總部 -> end-of-day event
    await expect(page.getByText(/第 1 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '大街巷弄（宣傳車）' }).click();
    await playTruckMinigame(page);
    await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
    await resolveEventModal(page, 0);

    // Days 2–6: landmark visits & advancing
    for (let day = 2; day <= 6; day++) {
      await expect(page.getByText(new RegExp(`第 ${day} \\/ 6 天`))).toBeVisible();
      await page.locator('.landmark-btn', { hasText: '媽祖廟口大埕' }).click();
      await resolveEventModal(page, 0);
      await advanceDayQuickly(page);
    }

    await completeEveAndVote(page, 2, 0);
    await expect(page.getByText(/小海建築師（你）/)).toBeVisible();
    await expect(page.getByText('每區都有共融公園溜滑梯')).toBeVisible();
    await expect(page.getByText('安全通學人行道與斑馬線')).toBeVisible();

    guard.assertNoErrors();
  });

  test('Scenario 4: Full 6-day campaign with 小莓 + save & reload on Day 3 -> resume -> complete Days 4–6 -> Election Day -> ResultCertificate', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    await completeSetup(page, {
      heroName: '小莓',
      candidateName: '小莓小天使',
      policyIndices: [0, 2, 5],
    });
    await drawBallotNumber(page);

    // Days 1–2
    await page.locator('.landmark-btn', { hasText: '幸福國小校門口' }).click();
    await resolveEventModal(page, 0);
    await advanceDayQuickly(page);

    await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
    await page.locator('.landmark-btn', { hasText: '寶島觀光夜市' }).click();
    await resolveEventModal(page, 0);
    await advanceDayQuickly(page);

    // On Day 3, reload and resume
    await expect(page.getByText(/第 3 \/ 6 天/)).toBeVisible();
    await page.reload();
    const resumeBtn = page.getByRole('button', { name: /▶️ 繼續選戰（第 3 天・小莓小天使）/ });
    await expect(resumeBtn).toBeVisible();
    await resumeBtn.click();
    await expect(page.getByText(/第 3 \/ 6 天/)).toBeVisible();

    // Complete Days 3–6
    for (let day = 3; day <= 6; day++) {
      await expect(page.getByText(new RegExp(`第 ${day} \\/ 6 天`))).toBeVisible();
      await page.locator('.landmark-btn', { hasText: '競選總部（喝珍奶休息）' }).click();
      await advanceDayQuickly(page);
    }

    await completeEveAndVote(page, 0, 0);
    await expect(page.getByText(/小莓小天使（你）/)).toBeVisible();
    await expect(page.getByText('📜 寶島幸福市・小小公民證書')).toBeVisible();

    guard.assertNoErrors();
  });

  test('Scenario 5: Full 6-day campaign -> ResultCertificate -> 再玩一次！挑戰不同角色 -> complete 2nd setup & ballot draw cleanly', async ({
    page,
  }) => {
    const guard = attachErrorGuard(page);
    await gotoApp(page);

    // 1st campaign with 小陽
    await completeSetup(page, { heroName: '小陽', candidateName: '一號小陽' });
    await drawBallotNumber(page);

    for (let day = 1; day <= 6; day++) {
      await expect(page.getByText(new RegExp(`第 ${day} \\/ 6 天`))).toBeVisible();
      await advanceDayQuickly(page);
    }

    await completeEveAndVote(page, 0, 0);
    await expect(page.getByText(/一號小陽（你）/)).toBeVisible();

    // Click 再玩一次！挑戰不同角色 -> transitions directly to Setup
    await page.getByRole('button', { name: '🔄 再玩一次！挑戰不同角色' }).click();
    await expect(page.getByRole('heading', { name: '打造你的小市長候選人' })).toBeVisible();

    // Choose different hero (小海) & name & policies
    await page.getByRole('button', { name: /小海/ }).click();
    await page.locator('#candidate-name-input').fill('二輪小海');
    const submitBtn = page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(page.getByRole('heading', { name: '選委會號次抽籤儀式' })).toBeVisible();
    await drawBallotNumber(page);

    // Verify 2nd campaign starts cleanly at Day 1 with AP 2/2 and new candidate name
    await expect(page.getByText(/第 1 \/ 6 天・🎯 行動 2\/2/)).toBeVisible();
    await expect(page.getByText('二輪小海 候選人')).toBeVisible();

    guard.assertNoErrors();
  });
});
