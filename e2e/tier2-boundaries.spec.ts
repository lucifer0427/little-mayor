import { expect, test } from '@playwright/test';
import {
  attachErrorGuard,
  completeSetup,
  drawBallotNumber,
  gotoApp,
  reachElectionEve,
  resolveEventModal,
} from './helpers';

test.describe('Tier 2: Boundary & Corner Cases', () => {
  test.describe.configure({ timeout: 60000 });
  test.describe('Setup Boundaries', () => {
    test('empty candidate name disables submit button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      await page.locator('#candidate-name-input').fill('');
      await expect(page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' })).toBeDisabled();

      guard.assertNoErrors();
    });

    test('whitespace-only candidate name disables submit button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      await page.locator('#candidate-name-input').fill('    ');
      await expect(page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' })).toBeDisabled();

      guard.assertNoErrors();
    });

    test('candidate name longer than 10 characters is truncated by maxLength=10', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      const input = page.locator('#candidate-name-input');
      await expect(input).toHaveAttribute('maxlength', '10');
      await input.fill('一二三四五六七八九十甲乙丙');
      await expect(input).toHaveValue('一二三四五六七八九十');

      guard.assertNoErrors();
    });

    test('selecting a 4th policy performs FIFO swap keeping 3 selected', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      const policyButtons = page.locator('section').nth(2).locator('button[aria-pressed]');
      // Initially indices 0, 2, 4 are pressed
      await expect(policyButtons.nth(0)).toHaveAttribute('aria-pressed', 'true');
      await expect(policyButtons.nth(1)).toHaveAttribute('aria-pressed', 'false');

      // Click index 1 -> oldest (0) should be deselected, index 1 becomes pressed
      await policyButtons.nth(1).click();
      await expect(policyButtons.nth(0)).toHaveAttribute('aria-pressed', 'false');
      await expect(policyButtons.nth(1)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByText(/已選 3\/3/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('deselecting a policy drops count to 2/3 and disables submit button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      const policyButtons = page.locator('section').nth(2).locator('button[aria-pressed]');
      await policyButtons.nth(0).click();

      await expect(page.getByText(/已選 2\/3/)).toBeVisible();
      await expect(page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' })).toBeDisabled();

      guard.assertNoErrors();
    });
  });

  test.describe('Draw & Map Boundaries', () => {
    test('rapid double-click on draw button does not crash or duplicate draw', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '快手俠' });

      const drawBtn = page.getByRole('button', { name: '✋ 伸手抽出我的號次！' });
      await drawBtn.dblclick();

      const enterBtn = page.getByRole('button', { name: '🏙️ 進入「寶島幸福市」開始選戰 →' });
      await expect(enterBtn).toBeVisible({ timeout: 5000 });
      await enterBtn.click();
      await expect(page.getByText(/今日行程（AP: 2\/2）/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('early end-of-day with full AP triggers daily random event and advances day', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await expect(page.getByText(/第 1 \/ 6 天/)).toBeVisible();
      await page.getByRole('button', { name: '結束今天 →' }).click();
      await expect(page.locator('dialog[open]')).toBeVisible();
      await resolveEventModal(page, 0);

      await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
      await expect(page.getByText(/今日行程（AP: 2\/2）/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('visiting the same landmark twice in one day is disabled', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      const schoolBtn = page.getByRole('button', { name: /幸福國小校門口/ });
      await schoolBtn.click();
      await resolveEventModal(page, 0);

      const visitedSchoolBtn = page.getByRole('button', { name: /幸福國小校門口.*（已完成）/ });
      await expect(visitedSchoolBtn).toBeDisabled();

      guard.assertNoErrors();
    });

    test('low energy and money disables costly landmarks while HQ rest remains enabled', async ({ page }) => {
      test.setTimeout(60000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '省錢王' });
      await drawBallotNumber(page);

      // Modify saved state to low energy (5) and low money (500), then reload & resume
      await page.evaluate(() => {
        const raw = window.localStorage.getItem('little-mayor-save-v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.energy = 5;
          parsed.money = 500;
          window.localStorage.setItem('little-mayor-save-v1', JSON.stringify(parsed));
        }
      });

      await page.reload();
      await page.getByRole('button', { name: /▶️ 繼續選戰/ }).click();

      await expect(page.getByRole('button', { name: /市民電視台/ })).toBeDisabled();
      await expect(page.getByRole('button', { name: /傳統早市/ })).toBeDisabled();
      await expect(page.getByRole('button', { name: /競選總部（喝珍奶休息）/ })).toBeEnabled();

      guard.assertNoErrors();
    });

    test('HQ rest recovers energy and money from low-resource state', async ({ page }) => {
      test.setTimeout(60000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '珍奶控' });
      await drawBallotNumber(page);

      await page.evaluate(() => {
        const raw = window.localStorage.getItem('little-mayor-save-v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.energy = 10;
          parsed.money = 500;
          window.localStorage.setItem('little-mayor-save-v1', JSON.stringify(parsed));
        }
      });

      await page.reload();
      await page.getByRole('button', { name: /▶️ 繼續選戰/ }).click();

      await page.getByRole('button', { name: /競選總部（喝珍奶休息）/ }).click();
      await expect(page.getByText(/⚡ 活力 45/)).toBeVisible();
      await expect(page.getByText(/💰 \$3,500/)).toBeVisible();

      guard.assertNoErrors();
    });
  });

  test.describe('Voting & Modals Boundaries', () => {
    test('stamping outside box shows invalid ballot alert and casts invalid vote', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' }).click();

      await page.getByRole('button', { name: '🧪 測試蓋出格（無效票）' }).click();
      await expect(page.getByRole('alert')).toContainText('無效票');

      await page.getByRole('button', { name: '📥 將選票對摺投入票匭！' }).click();
      await expect(page.getByText('📣 即時公開唱票開票中')).toBeVisible({ timeout: 5000 });

      guard.assertNoErrors();
    });

    test('stamping two candidates shows invalid ballot alert and marks two rows', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' }).click();

      await page.getByRole('button', { name: '🧪 測試蓋兩人（無效票）' }).click();
      await expect(page.getByRole('alert')).toContainText('只能選 1 人');
      await expect(page.locator('button', { hasText: '💮' })).toHaveCount(2);

      guard.assertNoErrors();
    });

    test('submit ballot button is disabled before stamping any candidate', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' }).click();

      await expect(page.getByRole('button', { name: '📥 將選票對摺投入票匭！' })).toBeDisabled();

      guard.assertNoErrors();
    });

    test('switching candidate stamp moves stamp and clears prior invalid-vote warning', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' }).click();

      await page.getByRole('button', { name: '🧪 測試蓋出格（無效票）' }).click();
      await expect(page.getByRole('alert')).toBeVisible();

      const candidateButtons = page.locator('button').filter({ hasText: /號.*(圈選|💮)/ });
      await candidateButtons.nth(0).click();
      await expect(page.getByRole('alert')).toBeHidden();
      await expect(candidateButtons.nth(0)).toContainText('💮');

      await candidateButtons.nth(1).click();
      await expect(candidateButtons.nth(0)).toContainText('圈選');
      await expect(candidateButtons.nth(1)).toContainText('💮');

      guard.assertNoErrors();
    });

    test('closing Election Bulletin and Civic Encyclopedia via ✖ 關閉 closes dialogs cleanly', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '📰 選舉公報' }).click();
      await expect(page.locator('dialog[open]')).toBeVisible();
      await page.locator('dialog[open]').getByRole('button', { name: '✖ 關閉' }).click();
      await expect(page.locator('dialog[open]')).toBeHidden();

      await page.getByRole('button', { name: /📖 選舉小百科/ }).click();
      await expect(page.locator('dialog[open]')).toBeVisible();
      await page.locator('dialog[open]').getByRole('button', { name: '✖ 關閉' }).click();
      await expect(page.locator('dialog[open]')).toBeHidden();

      guard.assertNoErrors();
    });
  });

  test.describe('Persistence & Corruption Boundaries', () => {
    test('corrupted JSON in little-mayor-save-v1 does not crash and omits resume button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await page.addInitScript(() => {
        window.localStorage.setItem('little-mayor-save-v1', '{not-valid-json');
      });
      await gotoApp(page);

      await expect(page.getByRole('button', { name: '🚀 登記參選！開始遊戲' })).toBeVisible();
      await expect(page.getByRole('button', { name: /▶️ 繼續選戰/ })).toHaveCount(0);

      guard.assertNoErrors();
    });

    test('partial/invalid object in little-mayor-save-v1 does not crash and omits resume button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await page.addInitScript(() => {
        window.localStorage.setItem('little-mayor-save-v1', JSON.stringify({ foo: 'bar', day: 'invalid' }));
      });
      await gotoApp(page);

      await expect(page.getByRole('button', { name: '🚀 登記參選！開始遊戲' })).toBeVisible();
      await expect(page.getByRole('button', { name: /▶️ 繼續選戰/ })).toHaveCount(0);

      guard.assertNoErrors();
    });

    test('corrupted little-mayor-encyclopedia-v1 falls back to default 1/8 unlocked entry', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await page.addInitScript(() => {
        window.localStorage.setItem('little-mayor-encyclopedia-v1', '{bad-json');
      });
      await gotoApp(page);

      await page.getByRole('button', { name: '📖 《臺灣選舉小百科》' }).click();
      await expect(page.getByRole('heading', { name: /📖 臺灣選舉小百科（1\/\d+）/ })).toBeVisible();

      guard.assertNoErrors();
    });

    test('null string in storage keys loads cleanly without crash', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await page.addInitScript(() => {
        window.localStorage.setItem('little-mayor-save-v1', 'null');
        window.localStorage.setItem('little-mayor-encyclopedia-v1', 'null');
      });
      await gotoApp(page);

      await expect(page.getByRole('heading', { name: '小小市長大作戰' })).toBeVisible();
      await expect(page.getByRole('button', { name: '🚀 登記參選！開始遊戲' })).toBeVisible();

      guard.assertNoErrors();
    });

    test('3D city canvas renders on map phase without WebGL or uncaught errors', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      const canvas = page.locator('.city-viewport canvas');
      await expect(canvas).toBeVisible({ timeout: 10000 });
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(100);
      expect(box!.height).toBeGreaterThan(100);

      guard.assertNoErrors();
    });
  });
});
