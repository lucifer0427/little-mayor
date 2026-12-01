import { expect, type Page } from '@playwright/test';

export interface ErrorGuard {
  errors: Error[];
  assertNoErrors: () => void;
}

export function attachErrorGuard(page: Page): ErrorGuard {
  const errors: Error[] = [];
  page.on('pageerror', (err) => {
    errors.push(err);
  });
  return {
    errors,
    assertNoErrors: () => {
      expect(errors, `Expected no uncaught pageerrors, got: ${errors.map((e) => e.message).join('; ')}`).toEqual([]);
    },
  };
}

export async function gotoApp(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: '小小市長大作戰' })).toBeVisible();
}

export interface SetupOptions {
  heroName?: string;
  candidateName?: string;
  policyIndices?: [number, number, number];
}

export async function completeSetup(page: Page, options?: SetupOptions): Promise<void> {
  const startBtn = page.getByRole('button', { name: /登記參選！開始遊戲|重新登記參選/ });
  await startBtn.click();
  await expect(page.getByRole('heading', { name: '打造你的小市長候選人' })).toBeVisible();

  if (options?.heroName) {
    await page.getByRole('button', { name: new RegExp(options.heroName) }).click();
  }

  if (options?.candidateName !== undefined) {
    await page.locator('#candidate-name-input').fill(options.candidateName);
  }

  if (options?.policyIndices) {
    const policyButtons = page.locator('section').nth(2).locator('button[aria-pressed]');
    const count = await policyButtons.count();
    for (let i = 0; i < count; i++) {
      const pressed = await policyButtons.nth(i).getAttribute('aria-pressed');
      if (pressed === 'true') {
        await policyButtons.nth(i).click();
      }
    }
    for (const idx of options.policyIndices) {
      await policyButtons.nth(idx).click();
    }
  }

  const submitBtn = page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' });
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();
  await expect(page.getByRole('heading', { name: '選委會號次抽籤儀式' })).toBeVisible();
}

export async function drawBallotNumber(page: Page): Promise<void> {
  await page.getByRole('button', { name: '✋ 伸手抽出我的號次！' }).click();
  const enterCityBtn = page.getByRole('button', { name: '🏙️ 進入「寶島幸福市」開始選戰 →' });
  await expect(enterCityBtn).toBeVisible({ timeout: 10000 });
  await enterCityBtn.click();
  await expect(page.getByText(/今日行程（AP:/)).toBeVisible();
}

export async function resolveEventModal(page: Page, choiceIndex = 0): Promise<void> {
  const choices = page.locator('dialog[open] button', { hasText: '👉' });
  await expect(choices.first()).toBeVisible({ timeout: 10000 });
  await choices.nth(choiceIndex).click();
  const continueBtn = page.locator('dialog[open]').getByRole('button', { name: '繼續選戰 →' });
  await expect(continueBtn).toBeVisible();
  await continueBtn.click();
}

export async function advanceDayQuickly(page: Page): Promise<void> {
  await page.getByRole('button', { name: '結束今天 →' }).click();
  await resolveEventModal(page, 0);
}

export async function reachElectionEve(page: Page): Promise<void> {
  const eveHeading = page.getByRole('heading', { name: '寶島幸福市・選前之夜舞台' });
  for (let i = 0; i < 6; i++) {
    if (await eveHeading.isVisible()) break;
    await advanceDayQuickly(page);
  }
  await expect(eveHeading).toBeVisible();
}

export async function completeEveAndVote(
  page: Page,
  speechIndex = 0,
  candidateIndex = 0
): Promise<void> {
  await expect(page.getByRole('heading', { name: '寶島幸福市・選前之夜舞台' })).toBeVisible();
  const speechButtons = page.locator('button', { hasText: '🎤' });
  await speechButtons.nth(speechIndex).click();

  const goVoteBtn = page.getByRole('button', { name: '明天去投票！🗳️' });
  await expect(goVoteBtn).toBeVisible({ timeout: 5000 });
  await goVoteBtn.click();

  const checkinBtn = page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' });
  await expect(checkinBtn).toBeVisible({ timeout: 10000 });
  await checkinBtn.click();

  const candidateButtons = page.locator('button').filter({ hasText: /號.*(圈選|💮)/ });
  await expect(candidateButtons.first()).toBeVisible();
  await candidateButtons.nth(candidateIndex).click();

  await page.getByRole('button', { name: '📥 將選票對摺投入票匭！' }).click();

  const resultBtn = page.getByRole('button', { name: '🏆 查看當選公告與《小小公民證書》 →' });
  await expect(resultBtn).toBeVisible({ timeout: 15000 });
  await resultBtn.click();
  await expect(page.getByText('📜 寶島幸福市・小小公民證書')).toBeVisible();
}

export async function playMarketMinigame(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: '🥬 傳統早市：握手發面紙！' })).toBeVisible();

  const finishBtn = page.getByRole('button', { name: '✅ 回到城市地圖' });
  // Interact with friendly stalls for a couple of rounds before waiting out the 18s timer
  for (let round = 0; round < 3; round++) {
    if (await finishBtn.isVisible()) break;
    const friendlyStalls = page.locator('button', { hasText: /買菜阿嬤|散步阿公|親子媽媽|熱心青年/ });
    const count = await friendlyStalls.count();
    if (count > 0) {
      await friendlyStalls.first().click().catch(() => {});
    }
    await page.waitForTimeout(1000);
  }

  await expect(finishBtn).toBeVisible({ timeout: 25000 });
  await finishBtn.click();
}

export async function playTruckMinigame(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: '🚐 宣傳車掃街廣播！' })).toBeVisible();

  const broadcastBtn = page.getByRole('button', { name: '📣 廣播拜託支持！' });
  // Zone 0 is normal ('熱鬧商店街') for the first 2.4s; click twice safely
  if (await broadcastBtn.isVisible()) {
    await broadcastBtn.click().catch(() => {});
    await page.waitForTimeout(300);
    await broadcastBtn.click().catch(() => {});
  }

  const finishBtn = page.getByRole('button', { name: '✅ 結束掃街，回到城市地圖' });
  await expect(finishBtn).toBeVisible({ timeout: 26000 });
  await finishBtn.click();
}
