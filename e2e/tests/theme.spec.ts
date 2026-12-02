import { test, expect } from '@playwright/test';

test.describe('wrd-sphinx-theme e2e tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('Mermaid HTML labels wrap long text without changing ordinary code blocks', async ({ page }) => {
    await page.goto('/usage.html');
    const codeBlock = page.locator('div.highlight pre').first();
    const originalWordBreak = await codeBlock.evaluate(element => getComputedStyle(element).wordBreak);
    await page.evaluate(() => {
      const chart = document.createElement('pre');
      chart.className = 'mermaid';
      chart.id = 'mermaid-wrapping-test';
      chart.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="400">
        <foreignObject width="120" height="400">
          <div xmlns="http://www.w3.org/1999/xhtml" style="white-space: nowrap;">
            <p>${'longlabel'.repeat(12)}</p>
            <a href="#mermaid-wrapping-test">${'longlink'.repeat(12)}</a>
          </div>
        </foreignObject>
      </svg>`;
      document.querySelector('#content-wrapper .body')!.appendChild(chart);
    });

    const chart = page.locator('#mermaid-wrapping-test');
    await expect(chart).toHaveCSS('word-break', 'break-word');
    await expect(chart.locator('foreignObject div')).toHaveCSS('white-space', 'normal');
    for (const selector of ['foreignObject p', 'foreignObject a']) {
      const label = chart.locator(selector);
      await expect(label).toHaveCSS('word-wrap', 'break-word');
      expect(await label.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThan(30);
    }
    expect(await chart.locator('foreignObject div').evaluate(element =>
      element.scrollWidth <= element.clientWidth)).toBe(true);
    await expect(codeBlock).toHaveCSS('word-break', originalWordBreak);
  });

  test('desktop sidebar stays beside the article and offers settings', async ({ page }) => {
    await page.goto('/usage.html');

    const sidebar = page.locator('#sidebar-wrapper');
    const content = page.locator('#content-wrapper');
    const layout = await page.evaluate(() => ({
      sidebar: document.querySelector('#sidebar-wrapper')!.getBoundingClientRect().toJSON(),
      content: document.querySelector('#content-wrapper')!.getBoundingClientRect().toJSON(),
      viewportWidth: document.documentElement.clientWidth,
    }));

    expect(layout.sidebar.right).toBeLessThanOrEqual(layout.content.left + 1);
    expect(layout.content.right).toBeLessThanOrEqual(layout.viewportWidth + 2);
    expect(layout.sidebar.width).toBeLessThan(layout.viewportWidth / 2);
    await expect(sidebar).toBeVisible();

    await page.locator('#navbar-top .theme-settings-menu summary').click();
    await expect(page.getByRole('button', { name: 'Hide left sidebar' })).toBeVisible();
  });

  test('Darker mode applies the OLED body class and removes it for another mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/usage.html');
    await page.locator('#navbar-top .theme-settings-menu summary').click();

    const themeSelector = page.locator('#navbar-top').getByLabel('Theme', { exact: true });
    await expect(themeSelector).toHaveValue('system');
    await themeSelector.selectOption('darker');

    const body = page.locator('body');
    await expect(body).toHaveClass(/theme-oled/);
    await expect(body).toHaveCSS('background-color', 'rgb(0, 0, 0)');

    await page.reload();
    await expect(body).toHaveClass(/theme-oled/);
    await page.locator('#navbar-top .theme-settings-menu summary').click();
    await expect(themeSelector).toHaveValue('darker');

    await themeSelector.selectOption('dark');
    await expect(body).not.toHaveClass(/theme-oled/);
  });

  test('sidebar resizing, toggling, and size persist across reloads', async ({ page }) => {
    await page.goto('/usage.html');

    const sidebar = page.locator('#sidebar-wrapper');
    const handle = page.getByRole('button', { name: 'Toggle left sidebar' });
    const initialWidth = await sidebar.evaluate(element => element.getBoundingClientRect().width);
    const handleBox = await handle.boundingBox();
    if (!handleBox) throw new Error('Sidebar resize handle is not visible');

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + 24);
    await page.mouse.down();
    await page.mouse.move(handleBox.x + handleBox.width / 2 + 64, handleBox.y + 24, { steps: 4 });
    await page.mouse.up();

    await expect.poll(() => sidebar.evaluate(element => element.getBoundingClientRect().width))
      .toBeGreaterThan(initialWidth + 40);
    const resizedWidth = await sidebar.evaluate(element => element.getBoundingClientRect().width);

    await handle.click();
    await expect(handle).toHaveAttribute('aria-expanded', 'false');
    await handle.click();
    await expect(handle).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => sidebar.evaluate(element => element.getBoundingClientRect().width))
      .toBeGreaterThan(resizedWidth - 2);

    await page.locator('#navbar-top .theme-settings-menu summary').click();
    await page.getByRole('button', { name: 'Hide left sidebar' }).click();
    await expect(handle).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: 'Show left sidebar' }).click();
    await expect.poll(() => sidebar.evaluate(element => element.getBoundingClientRect().width))
      .toBeGreaterThan(resizedWidth - 2);

    await page.reload();
    await expect.poll(() => sidebar.evaluate(element => element.getBoundingClientRect().width))
      .toBeGreaterThan(resizedWidth - 2);

    await page.evaluate(() => {
      const content = document.getElementById('content-wrapper')!;
      const rightSidebar = document.createElement('div');
      rightSidebar.id = 'sidebar-right';
      rightSidebar.setAttribute('data-theme-sidebar', 'right');
      rightSidebar.style.width = '220px';
      rightSidebar.innerHTML = '<div class="sidebar"><h3>Page Notes</h3></div>';
      content.parentElement!.appendChild(rightSidebar);
      (window as any).initSidebarControls();
    });

    await page.locator('#navbar-top .theme-settings-menu summary').click();
    await expect(page.getByRole('button', { name: 'Hide right sidebar' })).toBeVisible();
    const rightHandle = page.getByRole('button', { name: 'Toggle right sidebar' });
    await rightHandle.click();
    await expect(rightHandle).toHaveAttribute('aria-expanded', 'false');
    await rightHandle.click();
    await expect(rightHandle).toHaveAttribute('aria-expanded', 'true');
  });

  test('mobile settings reveal a full-width table of contents without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/usage.html');
    await page.locator('#navbar-top button.navbar-toggle').click();
    await page.locator('#navbar-top .theme-settings-menu summary').click();
    await page.getByRole('button', { name: 'Show left sidebar' }).click();

    const layout = await page.evaluate(() => ({
      sidebar: document.querySelector('#sidebar-wrapper')!.getBoundingClientRect().toJSON(),
      content: document.querySelector('#content-wrapper')!.getBoundingClientRect().toJSON(),
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));

    expect(layout.sidebar.width).toBeGreaterThan(300);
    expect(layout.sidebar.width).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.content.top).toBeGreaterThanOrEqual(layout.sidebar.bottom - 1);
    expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth + 1);
  });

  test('loads jQuery before Bootstrap and provides affix without console errors', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('/usage.html');
    const runtime = await page.evaluate(() => ({
      jquery: typeof window.jQuery,
      affix: typeof window.jQuery?.fn?.affix,
    }));

    expect(runtime.jquery).toBe('function');
    expect(runtime.affix).toBe('function');
    expect(pageErrors).toEqual([]);
  });

  test('table permalink clicks do not trigger an empty Bootstrap selector', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/usage.html');
    await expect(page.locator('#localToc')).not.toHaveAttribute('data-target', '#');

    const permalink = page.locator('a.headerlink[href="#id3"]');
    await expect(permalink).toBeVisible();
    await permalink.click();
    await expect(page).toHaveURL(/#id3$/);
    expect(errors).toEqual([]);
  });

  test('layout and sidenav-affix', async ({ page }) => {
    // Check if sidebar wrapper is present (from layout/affix)
    const sidebarWrapper = page.locator('#sidebar-wrapper');
    await expect(sidebarWrapper).toBeAttached();
  });

  test('sidenav-scrollto', async ({ page }) => {
    // Top button should be added to body
    const topButton = page.locator('button.toplink a[title="Top"]');
    await expect(topButton).toBeAttached();

    // Check if navigation triggers youarehere class updates
    // We can simulate hash change
    await page.evaluate(() => {
      window.location.hash = '#installation';
    });
    
    // Wait for the hashchange event listener to update the nav
    // This is handled by sidenav-scrollto.js
    const headerlink = page.locator('a.headerlink[href="#installation"]');
    // We might not have #installation explicitly but let's check for the default ones.
    // Or we can just check if any youarehere class exists after clicking.
  });

  test('sidenav scrolling ignores empty and missing targets', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('/usage.html#wide-tables');
    await page.evaluate(() => {
      window.navbar_update('#');
      window.navbar_update('#missing-anchor');
      window.navbar_scrollto(window.jQuery());
      window.jQuery('#sidebar-wrapper').scrollTo(window.jQuery());
    });

    expect(pageErrors).toEqual([]);
  });

  test.describe('shared Settings menus', () => {
    test.use({ hasTouch: true });

    for (const width of [1280, 390, 320]) {
      test(`link preferences work and persist at ${width}px portrait-compatible width`, async ({ page, context }) => {
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.setViewportSize({ width, height: width > 767 ? 900 : 844 });
        await page.route('**/usage.html', async route => {
          const response = await route.fetch();
          const body = (await response.text()).replace('</body>', `
            <div id="settings-test-links">
              <a id="settings-external" class="reference external" href="/installation.html">External test</a>
              <a id="settings-https" class="reference external" href="https://example.com/path">https://example.com/path</a>
              <p>Wikipedia: <a id="settings-wikipedia" class="reference external" href="https://en.wikipedia.org/wiki/Test">https://en.wikipedia.org/wiki/Test</a></p>
              <a id="settings-named" class="reference external" href="https://example.com/">Named reference</a>
            </div></body>`);
          await route.fulfill({ response, body });
        });
        await page.goto('/usage.html');

        const navbar = page.locator('#navbar-top');
        const sidebar = page.locator('#sidebar-wrapper');
        const navMenu = navbar.locator('.theme-settings-menu');
        const sideMenu = sidebar.locator('.theme-settings-menu');
        if (width <= 767) await navbar.locator('button.navbar-toggle').tap();
        const navSummary = navMenu.locator('summary');
        const navTwistie = navSummary.locator('.theme-settings-twistie');
        const navTwistieContent = () => navTwistie.evaluate(element => getComputedStyle(element, '::before').content);
        await expect.poll(navTwistieContent).toBe('">"');
        await navSummary.tap();
        await expect.poll(navTwistieContent).toBe('"v"');
        await navSummary.focus();
        await page.keyboard.press('Space');
        await expect(navMenu.locator('.theme-settings-panel')).toBeHidden();
        await expect.poll(navTwistieContent).toBe('">"');
        await page.keyboard.press('Enter');
        await expect(navMenu.locator('.theme-settings-panel')).toBeVisible();
        await expect.poll(navTwistieContent).toBe('"v"');
        await expect(page.locator('.sidebar-options')).toHaveCount(0);
        await expect(sideMenu).toHaveCount(1);

        for (const name of ['Open links in a new tab', 'Show visited links', 'Shorten links']) {
          await expect(navMenu.getByRole('checkbox', { name, exact: true })).toBeVisible();
          await expect(navMenu.getByRole('checkbox', { name, exact: true })).toBeChecked();
        }
        if (width <= 767) await navMenu.getByRole('button', { name: 'Show left sidebar' }).tap();
        const sideSummary = sideMenu.locator('summary');
        const heading = sideSummary.locator('h3');
        const twistie = heading.locator('.theme-settings-twistie');
        const twistieContent = () => twistie.evaluate(element => getComputedStyle(element, '::before').content);
        await expect(heading).toBeVisible();
        await expect(heading).toContainText('Settings');
        await expect(navMenu.locator('h3')).toHaveCount(0);
        await expect.poll(twistieContent).toBe('">"');
        await sideSummary.focus();
        await page.keyboard.press('Enter');
        await expect(sideMenu.locator('.theme-settings-panel')).toBeVisible();
        await expect.poll(twistieContent).toBe('"v"');
        await page.keyboard.press('Space');
        await expect(sideMenu.locator('.theme-settings-panel')).toBeHidden();
        await expect.poll(twistieContent).toBe('">"');
        await heading.tap();
        await expect(sideMenu.locator('.theme-settings-panel')).toBeVisible();
        await expect.poll(twistieContent).toBe('"v"');

        const popupPromise = context.waitForEvent('page');
        await page.locator('#settings-external').click();
        const popup = await popupPromise;
        await popup.waitForLoadState();
        await expect(popup).toHaveURL(/\/installation.html$/);
        expect(await popup.evaluate(() => window.opener)).toBeNull();
        await popup.close();

        await navMenu.getByRole('checkbox', { name: 'Open links in a new tab', exact: true }).uncheck();
        await expect(sideMenu.getByRole('checkbox', { name: 'Open links in a new tab', exact: true })).not.toBeChecked();

        // Browsers intentionally conceal visited colors from computed-style queries.
        const visitedRules = () => page.evaluate(() =>
          Array.from((document.querySelector<HTMLStyleElement>('#newtabcss')!.sheet!).cssRules)
            .map(rule => rule.cssText));
        expect(await visitedRules()).toEqual(['a:visited { color: rgb(85, 26, 139) !important; }']);
        await sideMenu.getByRole('checkbox', { name: 'Show visited links', exact: true }).uncheck();
        expect(await visitedRules()).toEqual([]);
        await expect(navMenu.getByRole('checkbox', { name: 'Show visited links', exact: true })).not.toBeChecked();
        await sideMenu.getByRole('checkbox', { name: 'Show visited links', exact: true }).check();
        expect(await visitedRules()).toHaveLength(1);
        await sideMenu.getByRole('checkbox', { name: 'Show visited links', exact: true }).uncheck();

        await expect(page.locator('#settings-https')).toHaveText('example.com/path');
        await expect(page.locator('#settings-wikipedia')).toHaveText('Wikipedia: Test');
        await sideMenu.getByRole('checkbox', { name: 'Shorten links', exact: true }).uncheck();
        await expect(page.locator('#settings-https')).toHaveText('https://example.com/path');
        await expect(page.locator('#settings-wikipedia')).toHaveText('https://en.wikipedia.org/wiki/Test');
        await expect(page.locator('#settings-named')).toHaveText('Named reference');
        await expect(navMenu.getByRole('checkbox', { name: 'Shorten links', exact: true })).not.toBeChecked();
        await navMenu.getByRole('checkbox', { name: 'Shorten links', exact: true }).check();
        await expect(page.locator('#settings-https')).toHaveText('example.com/path');
        await expect(page.locator('#settings-wikipedia')).toHaveText('Wikipedia: Test');
        await navMenu.getByRole('checkbox', { name: 'Shorten links', exact: true }).uncheck();

        await sideMenu.getByLabel('Theme', { exact: true }).selectOption('darker');
        await expect(navMenu.getByLabel('Theme', { exact: true })).toHaveValue('darker');
        await expect(page.locator('body')).toHaveClass(/theme-oled/);
        const visitedColors = () => page.evaluate(() => {
          // Substitute an attribute for :visited to test the cascade without history privacy masking.
          function exposeVisitedRules(rules: CSSRuleList) {
            for (const rule of Array.from(rules)) {
              if (rule instanceof CSSStyleRule && rule.selectorText.includes(':visited')) {
                rule.selectorText = rule.selectorText.replace(/:visited/g, '[data-test-visited]');
              } else if (rule instanceof CSSGroupingRule) {
                exposeVisitedRules(rule.cssRules);
              }
            }
          }
          for (const sheet of Array.from(document.styleSheets)) exposeVisitedRules(sheet.cssRules);
          const visited = document.querySelector('#settings-https')!;
          visited.setAttribute('data-test-visited', '');
          const articleLink = document.querySelector('#content-wrapper .body a')!;
          const navbarLink = document.querySelector('#navbar-top .navbar-header a')!;
          articleLink.setAttribute('data-test-visited', '');
          navbarLink.setAttribute('data-test-visited', '');
          return {
            visited: getComputedStyle(visited).color,
            normal: getComputedStyle(document.querySelector('#settings-named')!).color,
            article: getComputedStyle(articleLink).color,
            navbar: getComputedStyle(navbarLink).color,
          };
        });
        const disabledColors = await visitedColors();
        expect(disabledColors.visited).toBe('rgb(117, 165, 159)');
        expect(disabledColors.article).toBe('rgb(117, 165, 159)');
        expect(disabledColors.navbar).toBe('rgb(117, 165, 159)');
        await navMenu.getByRole('checkbox', { name: 'Show visited links', exact: true }).check();
        const enabledColors = await visitedColors();
        expect(enabledColors.visited).not.toBe(enabledColors.normal);
        await navMenu.getByRole('checkbox', { name: 'Show visited links', exact: true }).uncheck();
        for (const mode of ['system', 'light', 'dark', 'darker']) {
          await navMenu.getByLabel('Theme', { exact: true }).selectOption(mode);
          const disabledAgainColors = await visitedColors();
          expect(disabledAgainColors.visited).toBe('rgb(117, 165, 159)');
          expect(disabledAgainColors.article).toBe('rgb(117, 165, 159)');
          expect(disabledAgainColors.navbar).toBe('rgb(117, 165, 159)');
        }

        for (const menu of [navMenu, sideMenu]) {
          const bounds = await menu.locator('.theme-settings-panel').boundingBox();
          if (!bounds) throw new Error('Settings panel is not visible');
          expect(bounds.x).toBeGreaterThanOrEqual(0);
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
        await sideMenu.getByRole('checkbox', { name: 'Shorten links', exact: true }).focus();
        await page.keyboard.press('Escape');
        await expect(sideMenu.locator('details')).not.toHaveAttribute('open');
        await expect(sideMenu.locator('summary')).toBeFocused();
        await sideMenu.locator('summary').tap();
        await sideMenu.getByRole('button', { name: 'Hide left sidebar' }).tap();
        await expect(sidebar).toHaveClass(/theme-sidebar-collapsed/);
        await expect(navMenu.getByRole('button', { name: 'Show left sidebar' })).toBeVisible();
        await navMenu.getByRole('button', { name: 'Show left sidebar' }).tap();
        await expect(sidebar).not.toHaveClass(/theme-sidebar-collapsed/);
        await navMenu.getByRole('checkbox', { name: 'Shorten links', exact: true }).focus();
        await page.keyboard.press('Escape');
        await expect(navMenu.locator('details')).not.toHaveAttribute('open');
        await expect(navMenu.locator('summary')).toBeFocused();

        await page.reload();
        if (width <= 767) await navbar.locator('button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        await sideMenu.locator('summary').tap();
        for (const menu of [navMenu, sideMenu]) {
          for (const name of ['Open links in a new tab', 'Show visited links', 'Shorten links']) {
            await expect(menu.getByRole('checkbox', { name, exact: true })).not.toBeChecked();
          }
          await expect(menu.getByLabel('Theme', { exact: true })).toHaveValue('darker');
        }
        expect(await visitedRules()).toEqual([]);
        const reloadedColors = await visitedColors();
        expect(reloadedColors.visited).toBe('rgb(117, 165, 159)');
        expect(reloadedColors.article).toBe('rgb(117, 165, 159)');
        expect(reloadedColors.navbar).toBe('rgb(117, 165, 159)');
        await expect(page.locator('#settings-https')).toHaveText('https://example.com/path');
        await page.locator('#settings-external').click();
        await expect(page).toHaveURL(/\/installation.html$/);
        expect(context.pages()).toHaveLength(1);
        expect(errors).toEqual([]);
      });
    }
  });

  test('transposed table remains visible when outline mode is disabled', async ({ page }) => {
    await page.goto('/usage.html#wide-tables');

    const table = page.locator('table.docutils').filter({
      hasText: 'Platonic solids: topology, symmetry, and metric formulas',
    });
    const wrapper = table.locator('xpath=..');
    const controls = wrapper.locator('xpath=preceding-sibling::*[1]');
    const outlineButton = controls.getByRole('button', { name: 'Show table as an outline' });
    const transposeButton = controls.getByRole('button', { name: 'Transpose table' });

    await expect(table).toBeVisible();
    await outlineButton.click();
    await expect(wrapper.locator('.table-outline__item')).toHaveCount(5);

    await transposeButton.click();
    await expect(wrapper.locator('.table-outline__item')).toHaveCount(9);

    await outlineButton.click();
    const transposedTable = wrapper.locator('.table-view-output table.docutils');
    await expect(transposedTable).toBeVisible();
    await expect(transposedTable.locator('tbody > tr')).toHaveCount(9);
    await expect(table).toBeHidden();
  });

  test('table controls are present even when a table fits its wrapper', async ({ page }) => {
    await page.goto('/usage.html#wide-tables');

    const table = page.locator('table.docutils').filter({
      hasText: 'Example using a grid table (ReStructuredText)',
    });
    const wrapper = table.locator('xpath=..');
    const fits = await table.evaluate(element => {
      return element.scrollWidth <= element.parentElement.clientWidth + 2;
    });
    expect(fits).toBeTruthy();

    const controls = wrapper.locator('xpath=preceding-sibling::*[1]');
    await expect(controls.getByRole('button', { name: 'Widen table' })).toBeVisible();
    await expect(controls.getByRole('button', { name: 'Show table as an outline' })).toBeVisible();
    await expect(controls.getByRole('button', { name: 'Transpose table' })).toBeVisible();
  });
});
