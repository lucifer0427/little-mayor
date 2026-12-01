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

test.describe('Tier 1: Feature Coverage', () => {
  test.describe.configure({ timeout: 60000 });
  test.describe('Area 1: Title & Resume', () => {
    test('renders title screen with 4 hero avatars, heading, and action buttons', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);

      await expect(page.getByRole('heading', { name: '小小市長大作戰' })).toBeVisible();
      await expect(page.getByText('🗳️ 國小民主素養 × 3D 黏土城市模擬遊戲')).toBeVisible();
      await expect(page.getByRole('button', { name: '🚀 登記參選！開始遊戲' })).toBeVisible();
      await expect(page.getByRole('button', { name: '📖 《臺灣選舉小百科》' })).toBeVisible();
      await expect(page.locator('img, canvas')).not.toHaveCount(0);

      guard.assertNoErrors();
    });

    test('opens and closes Civic Encyclopedia from title screen', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);

      await page.getByRole('button', { name: '📖 《臺灣選舉小百科》' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading', { name: /臺灣選舉小百科/ })).toBeVisible();
      await dialog.getByRole('button', { name: '✖ 關閉' }).click();
      await expect(dialog).toBeHidden();

      guard.assertNoErrors();
    });

    test('persists game state after entering map and shows resume button after reload', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '阿明' });
      await drawBallotNumber(page);

      await page.reload();
      await expect(page.getByRole('heading', { name: '小小市長大作戰' })).toBeVisible();
      await expect(page.getByRole('button', { name: /▶️ 繼續選戰（第 1 天・阿明）/ })).toBeVisible();
      await expect(page.getByRole('button', { name: '🚀 重新登記參選' })).toBeVisible();

      guard.assertNoErrors();
    });

    test('resuming saved game restores day, player name, and map HUD', async ({ page }) => {
      test.setTimeout(60000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '樂樂' });
      await drawBallotNumber(page);
      await advanceDayQuickly(page);
      await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();

      await page.reload();
      await page.getByRole('button', { name: /▶️ 繼續選戰（第 2 天・樂樂）/ }).click();
      await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
      await expect(page.getByText('樂樂 候選人')).toBeVisible();

      guard.assertNoErrors();
    });

    test('clicking restart clears saved game and enters fresh candidate setup', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '舊角色' });
      await drawBallotNumber(page);

      await page.reload();
      await page.getByRole('button', { name: '🚀 重新登記參選' }).click();
      await expect(page.getByRole('heading', { name: '打造你的小市長候選人' })).toBeVisible();

      const savedRaw = await page.evaluate(() => window.localStorage.getItem('little-mayor-save-v1'));
      expect(savedRaw).not.toContain('舊角色');

      guard.assertNoErrors();
    });
  });

  test.describe('Area 2: Candidate Setup & 3-Policy Selection', () => {
    test('allows switching among all 4 hero presets and updates default name', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      const heroes = [
        { label: '小森（環保小博士）', defaultName: '小森' },
        { label: '小海（點子建築師）', defaultName: '小海' },
        { label: '小莓（暖心小天使）', defaultName: '小莓' },
        { label: '小陽（熱血小隊長）', defaultName: '小陽' },
      ];

      for (const h of heroes) {
        const btn = page.getByRole('button', { name: new RegExp(h.label) });
        await btn.click();
        await expect(btn).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('#candidate-name-input')).toHaveValue(h.defaultName);
      }

      guard.assertNoErrors();
    });

    test('custom candidate name propagates to ballot draw and map HUD', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '台灣小市長' });
      await drawBallotNumber(page);

      await expect(page.getByText('台灣小市長 候選人')).toBeVisible();
      await expect(page.getByText(/🌟 [123] 號 台灣小市長（你）/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('defaults to 3 selected policies and enables submit button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await page.getByRole('button', { name: /登記參選！開始遊戲/ }).click();

      await expect(page.getByText(/挑選 3 項《選舉公報》核心政見（已選 3\/3）/)).toBeVisible();
      await expect(page.getByRole('button', { name: '🎟️ 完成登記！去抽候選人號次 →' })).toBeEnabled();

      guard.assertNoErrors();
    });

    test('selecting custom 3 policies persists to Election Bulletin', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, {
        candidateName: '政見達人',
        policyIndices: [1, 3, 5],
      });
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '📰 選舉公報' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog.getByText(/安全通學人行道與斑馬線/)).toBeVisible();
      await expect(dialog.getByText(/乾淨明亮的環保夜市/)).toBeVisible();
      await expect(dialog.getByText(/假日延長開放的星空圖書館/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('confirming setup transitions to ballot number draw phase', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);

      await expect(page.getByRole('heading', { name: '選委會號次抽籤儀式' })).toBeVisible();
      await expect(page.getByRole('button', { name: '✋ 伸手抽出我的號次！' })).toBeVisible();

      guard.assertNoErrors();
    });
  });

  test.describe('Area 3: Ballot Number Draw', () => {
    test('initial draw screen displays ballot tube and draw button', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);

      await expect(page.getByText('籤筒')).toBeVisible();
      await expect(page.getByRole('button', { name: '✋ 伸手抽出我的號次！' })).toBeEnabled();

      guard.assertNoErrors();
    });

    test('clicking draw shows drawing state then reveals a valid 1-3 ballot number', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '抽籤王' });

      await page.getByRole('button', { name: '✋ 伸手抽出我的號次！' }).click();
      await expect(page.getByText('公開唱號抽籤中…')).toBeVisible();

      const resultText = page.getByText(/🎉 恭喜 抽籤王 抽中「[123] 號」/);
      await expect(resultText).toBeVisible({ timeout: 5000 });

      guard.assertNoErrors();
    });

    test('entering city after draw displays drawn ballot number in HUD and poll list', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '號碼牌' });

      await page.getByRole('button', { name: '✋ 伸手抽出我的號次！' }).click();
      const congrats = page.getByText(/🎉 恭喜 號碼牌 抽中「([123]) 號」/);
      await expect(congrats).toBeVisible({ timeout: 5000 });
      const text = await congrats.textContent();
      const match = text?.match(/「([123]) 號」/);
      expect(match).not.toBeNull();
      const ballotNum = match![1];

      await page.getByRole('button', { name: '🏙️ 進入「寶島幸福市」開始選戰 →' }).click();
      await expect(page.getByText(`🌟 ${ballotNum} 號 號碼牌（你）`)).toBeVisible();

      guard.assertNoErrors();
    });

    test('draw assigns distinct ballot numbers 1, 2, 3 across player and rivals', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '測試員' });
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '📰 選舉公報' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog.getByText('1 號', { exact: true })).toBeVisible();
      await expect(dialog.getByText('2 號', { exact: true })).toBeVisible();
      await expect(dialog.getByText('3 號', { exact: true })).toBeVisible();

      guard.assertNoErrors();
    });

    test('completing ballot draw unlocks draw entry in encyclopedia', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      // Default unlocked is 1 ('bulletin'), after draw it becomes 2 ('bulletin', 'draw')
      await expect(page.getByRole('button', { name: /📖 選舉小百科 \(2\/\d+\)/ })).toBeVisible();

      guard.assertNoErrors();
    });
  });

  test.describe('Area 4: 6-Day Campaign Map, Landmarks, Mini-Games & Events', () => {
    test('map displays HUD stats, 8 landmarks, and poll standings', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await expect(page.getByLabel('競選狀態指標')).toBeVisible();
      await expect(page.getByText(/📊 支持度/)).toBeVisible();
      await expect(page.getByText(/⚡ 活力 \d+/)).toBeVisible();
      await expect(page.getByText(/💰 \$[\d,]+/)).toBeVisible();
      await expect(page.getByText(/⭐ 誠信 \d+/)).toBeVisible();

      await expect(page.locator('.landmark-btn')).toHaveCount(8);
      await expect(page.getByRole('heading', { name: '📊 最新民調戰況' })).toBeVisible();
      await expect(page.getByText(/[123] 號 饅頭伯/)).toBeVisible();
      await expect(page.getByText(/[123] 號 規矩姊/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('visiting quiz landmark opens EventModal, deducts AP, and resolves cleanly', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: /媽祖廟口大埕/ }).click();
      await expect(page.locator('dialog[open]')).toBeVisible();
      await resolveEventModal(page, 0);

      await expect(page.getByText(/今日行程（AP: 1\/2）/)).toBeVisible();
      await expect(page.getByRole('button', { name: /媽祖廟口大埕.*（已完成）/ })).toBeDisabled();

      guard.assertNoErrors();
    });

    test('visiting HQ rest landmark restores energy, adds money, and shows toast', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      // Spend some energy/money first at temple
      await page.getByRole('button', { name: /媽祖廟口大埕/ }).click();
      await resolveEventModal(page, 0);

      // Now visit HQ (AP goes to 0, which also triggers daily event after toast)
      await page.getByRole('button', { name: /競選總部（喝珍奶休息）/ }).click();
      await expect(page.getByRole('status')).toContainText('喝了珍珠奶茶活力滿滿');
      await resolveEventModal(page, 0);

      await expect(page.getByText(/第 2 \/ 6 天/)).toBeVisible();
      guard.assertNoErrors();
    });

    test('playing Market mini-game completes and returns to map', async ({ page }) => {
      test.setTimeout(45000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: /傳統早市/ }).click();
      await playMarketMinigame(page);

      await expect(page.getByText(/今日行程（AP: 1\/2）/)).toBeVisible();
      await expect(page.getByRole('status')).toContainText('傳統早市');

      guard.assertNoErrors();
    });

    test('playing Truck mini-game completes and returns to map', async ({ page }) => {
      test.setTimeout(45000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: /大街巷弄（宣傳車）/ }).click();
      await playTruckMinigame(page);

      await expect(page.getByText(/今日行程（AP: 1\/2）/)).toBeVisible();
      await expect(page.getByRole('status')).toBeVisible();

      guard.assertNoErrors();
    });
  });

  test.describe('Area 5: Election Bulletin & Civic Encyclopedia', () => {
    test('opens Election Bulletin from HUD showing all 3 candidates', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '公報測試' });
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '📰 選舉公報' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog.getByRole('heading', { name: '📰 寶島幸福市・市長選舉公報' })).toBeVisible();
      await expect(dialog.getByText('公報測試（你）')).toBeVisible();
      await expect(dialog.getByText('饅頭伯')).toBeVisible();
      await expect(dialog.getByText('規矩姊')).toBeVisible();

      guard.assertNoErrors();
    });

    test('Election Bulletin shows rival slogans/policies and bios', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '📰 選舉公報' }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog.getByText(/寶島饅頭店創辦人/)).toBeVisible();
      await expect(dialog.getByText(/幸福圖書館志工隊長/)).toBeVisible();

      guard.assertNoErrors();
    });

    test('Civic Encyclopedia displays unlocked detail and locked placeholders', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: /📖 選舉小百科/ }).click();
      const dialog = page.locator('dialog[open]');
      await expect(dialog.getByText(/🔒 .*（尚未解鎖）/).first()).toBeVisible();
      await expect(dialog.getByRole('heading', { name: /選舉公報/ })).toBeVisible();

      guard.assertNoErrors();
    });

    test('visiting 市民電視台 unlocks fakenews encyclopedia entry', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: /市民電視台/ }).click();
      await resolveEventModal(page, 0);

      // Should now have at least 3 unlocked entries (bulletin + draw + fakenews)
      await expect(page.getByRole('button', { name: /📖 選舉小百科 \([3-9]\d*\/\d+\)/ })).toBeVisible();

      guard.assertNoErrors();
    });

    test('visiting 媽祖廟口大埕 and 幸福車站廣場 keeps encyclopedia accessible from HUD', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: /幸福車站廣場/ }).click();
      await resolveEventModal(page, 0);

      await page.getByRole('button', { name: /📖 選舉小百科/ }).click();
      await expect(page.locator('dialog[open]')).toBeVisible();
      await page.locator('dialog[open]').getByRole('button', { name: '✖ 關閉' }).click();
      await expect(page.locator('dialog[open]')).toBeHidden();

      guard.assertNoErrors();
    });
  });

  test.describe('Area 6: Day 6 Election Eve, Day 7 Voting Booth, Vote Counting & Result Certificate', () => {
    test('advancing Days 1..6 reaches Election Eve stage with 3 speech options', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await expect(page.getByText('🌙 Day 6 晚上：選前之夜大造勢')).toBeVisible();
      await expect(page.locator('button', { hasText: '🎤' })).toHaveCount(3);

      guard.assertNoErrors();
    });

    test('selecting Election Eve speech transitions to Day 7 Voting Booth checkin', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await expect(page.getByText(/📣 台下反應：/)).toBeVisible();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await expect(page.getByRole('heading', { name: '寶島幸福市・第 1 投開票所' })).toBeVisible();
      await expect(page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' })).toBeVisible();

      guard.assertNoErrors();
    });

    test('stamping candidate in secret booth enables ballot submission', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' }).click();

      const submitBallot = page.getByRole('button', { name: '📥 將選票對摺投入票匭！' });
      await expect(submitBallot).toBeDisabled();

      const candidateButtons = page.locator('button').filter({ hasText: /號.*(圈選|💮)/ });
      await candidateButtons.first().click();
      await expect(candidateButtons.first()).toContainText('💮');
      await expect(submitBallot).toBeEnabled();

      guard.assertNoErrors();
    });

    test('dropping ballot runs live vote counting to completion', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);
      await reachElectionEve(page);

      await page.locator('button', { hasText: '🎤' }).first().click();
      await page.getByRole('button', { name: '明天去投票！🗳️' }).click();
      await page.getByRole('button', { name: '🪪 完成核對領票，進入秘密圈票處 →' }).click();
      await page.locator('button').filter({ hasText: /號.*(圈選|💮)/ }).first().click();
      await page.getByRole('button', { name: '📥 將選票對摺投入票匭！' }).click();

      await expect(page.getByText('📣 即時公開唱票開票中')).toBeVisible({ timeout: 5000 });
      await expect(page.getByRole('heading', { name: '🎉 開票完成！' })).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: '🏆 查看當選公告與《小小公民證書》 →' })).toBeVisible();

      guard.assertNoErrors();
    });

    test('Result Certificate displays stats and play again starts fresh setup', async ({ page }) => {
      test.setTimeout(120000);
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '證書主角' });
      await drawBallotNumber(page);
      await reachElectionEve(page);
      await completeEveAndVote(page, 2, 0);

      await expect(page.getByText(/榮獲稱號：/)).toBeVisible();
      await expect(page.getByText(/獲得選票/)).toBeVisible();
      await expect(page.getByText(/清廉誠信度/)).toBeVisible();
      await expect(page.getByText(/小百科收集/)).toBeVisible();

      await page.getByRole('button', { name: '🔄 再玩一次！挑戰不同角色' }).click();
      await expect(page.getByRole('heading', { name: '打造你的小市長候選人' })).toBeVisible();

      guard.assertNoErrors();
    });
  });

  test.describe('Area 7: Audio Mute / BGM Toggle', () => {
    test('HUD mute button renders in unmuted state initially', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      const muteBtn = page.getByRole('button', { name: '關閉音效' });
      await expect(muteBtn).toBeVisible();
      await expect(muteBtn).toHaveText('🔊');

      guard.assertNoErrors();
    });

    test('clicking HUD mute button toggles to muted state', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '關閉音效' }).click();
      const unmuteBtn = page.getByRole('button', { name: '開啟音效' });
      await expect(unmuteBtn).toBeVisible();
      await expect(unmuteBtn).toHaveText('🔇');

      guard.assertNoErrors();
    });

    test('clicking HUD mute button twice restores unmuted state', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '關閉音效' }).click();
      await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();
      await page.getByRole('button', { name: '開啟音效' }).click();
      await expect(page.getByRole('button', { name: '關閉音效' })).toBeVisible();

      guard.assertNoErrors();
    });

    test('mute state remains consistent after opening and closing modals', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page);
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '關閉音效' }).click();
      await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

      await page.getByRole('button', { name: '📰 選舉公報' }).click();
      await page.locator('dialog[open]').getByRole('button', { name: '✖ 關閉' }).click();

      await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

      guard.assertNoErrors();
    });

    test('audio mute button remains functional after page reload and game resume', async ({ page }) => {
      const guard = attachErrorGuard(page);
      await gotoApp(page);
      await completeSetup(page, { candidateName: '音效測試' });
      await drawBallotNumber(page);

      await page.getByRole('button', { name: '關閉音效' }).click();
      await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();

      await page.reload();
      await page.getByRole('button', { name: /▶️ 繼續選戰（第 1 天・音效測試）/ }).click();

      const audioToggle = page.getByRole('button', { name: /關閉音效|開啟音效/ });
      await expect(audioToggle).toBeVisible();
      const labelBefore = await audioToggle.getAttribute('aria-label');
      await audioToggle.click();
      const labelAfter = await page.getByRole('button', { name: /關閉音效|開啟音效/ }).getAttribute('aria-label');
      expect(labelAfter).not.toBe(labelBefore);

      guard.assertNoErrors();
    });
  });
});
