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
    await page.locator('#navbar-top .theme-settings-menu summary').click();
    await expect(page.locator('#navbar-top .theme-settings-panel')).toBeHidden();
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
      test(`font family selection synchronizes and persists at ${width}px`, async ({ page }) => {
        const fontUrl = 'https://cdn.jsdelivr.net/gh/vsalvino/computer-modern@main/fonts/serif.css';
        let requests = 0;
        await page.route(fontUrl, async route => {
          requests++;
          await route.fulfill({
            contentType: 'text/css',
            body: '@font-face { font-family: "Computer Modern Serif"; src: local("serif"); }',
          });
        });
        await page.setViewportSize({ width, height: width > 767 ? 900 : 844 });
        await page.goto('/usage.html');
        const navbar = page.locator('#navbar-top');
        const navMenu = navbar.locator('.theme-settings-menu');
        const sideMenu = page.locator('#sidebar-wrapper .theme-settings-menu');
        if (width <= 767) await navbar.locator('button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        if (width <= 767) await navMenu.getByRole('button', { name: 'Show left sidebar' }).tap();
        await sideMenu.locator('summary').tap();

        const article = page.locator('#content-wrapper div.body');
        const paragraph = article.locator('p').first();
        const code = article.locator('div.highlight pre').first();
        const sidebar = page.locator('#sidebar-wrapper');
        const original = await paragraph.evaluate(element => getComputedStyle(element).fontFamily);
        const originalCode = await code.evaluate(element => getComputedStyle(element).fontFamily);
        const originalSidebar = await sidebar.evaluate(element => getComputedStyle(element).fontFamily);
        const originalSize = await paragraph.evaluate(element => getComputedStyle(element).fontSize);
        const originalLineHeight = await paragraph.evaluate(element => getComputedStyle(element).lineHeight);
        for (const menu of [navMenu, sideMenu]) {
          await expect(menu.getByRole('group', { name: 'Font family', exact: true }).getByRole('button'))
            .toHaveText(['Default', 'Monospace', 'Serif', 'Computer Modern']);
          await expect(menu.getByRole('button', { name: 'Default', exact: true })).toHaveAttribute('aria-pressed', 'true');
        }
        expect(requests).toBe(0);

        for (const [label, expected] of [['Monospace', 'monospace'], ['Serif', 'serif']] as const) {
          await sideMenu.getByRole('button', { name: label, exact: true }).tap();
          for (const menu of [navMenu, sideMenu]) {
            await expect(menu.getByRole('button', { name: label, exact: true })).toHaveAttribute('aria-pressed', 'true');
          }
          await expect(paragraph).toHaveCSS('font-family', expected);
          await expect(code).toHaveCSS('font-family', originalCode);
          await expect(sidebar).toHaveCSS('font-family', originalSidebar);
        }
        expect(requests).toBe(0);
        await navMenu.getByRole('button', { name: 'Computer Modern', exact: true }).tap();
        await expect.poll(() => requests).toBe(1);
        await expect(paragraph).toHaveCSS('font-family', '"Computer Modern Serif", serif');
        await expect(sideMenu.getByRole('button', { name: 'Computer Modern', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await expect.poll(() => page.evaluate(() =>
          Array.from(document.fonts).some(face => face.family.replace(/["']/g, '') === 'Computer Modern Serif'))).toBe(true);
        await expect(paragraph).toHaveCSS('font-size', originalSize);
        await expect(paragraph).toHaveCSS('line-height', originalLineHeight);

        await page.reload();
        if (width <= 767) await navbar.locator('button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        await sideMenu.locator('summary').tap();
        await expect.poll(() => requests).toBe(2);
        await expect(paragraph).toHaveCSS('font-family', '"Computer Modern Serif", serif');
        for (const menu of [navMenu, sideMenu]) {
          await expect(menu.getByRole('button', { name: 'Computer Modern', exact: true })).toHaveAttribute('aria-pressed', 'true');
        }
        const reset = sideMenu.getByRole('button', { name: 'Default', exact: true });
        await reset.focus();
        await page.keyboard.press('Space');
        await expect(paragraph).toHaveCSS('font-family', original);
        await expect(navMenu.getByRole('button', { name: 'Default', exact: true })).toHaveAttribute('aria-pressed', 'true');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
      });

      test(`reader preferences work and persist at ${width}px portrait-compatible width`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.setViewportSize({ width, height: width > 767 ? 900 : 844 });
        await page.goto('/usage.html');

        const navbar = page.locator('#navbar-top');
        const navMenu = navbar.locator('.theme-settings-menu');
        const sideMenu = page.locator('#sidebar-wrapper .theme-settings-menu');
        if (width <= 767) await navbar.locator('button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        if (width <= 767) await navMenu.getByRole('button', { name: 'Show left sidebar' }).tap();
        await sideMenu.locator('summary').tap();

        const article = page.locator('#content-wrapper div.body');
        const paragraph = article.locator('p').first();
        const articleWidth = () => article.evaluate(element => element.getBoundingClientRect().width);
        const paragraphStyle = () => paragraph.evaluate(element => {
          const style = getComputedStyle(element);
          return { fontSize: parseFloat(style.fontSize), lineHeight: parseFloat(style.lineHeight) };
        });
        const originalWidth = await articleWidth();
        const originalLeft = await article.evaluate(element => element.getBoundingClientRect().left);
        const originalStyle = await paragraphStyle();
        const contentWidth = await page.locator('#content-wrapper').evaluate(element => element.getBoundingClientRect().width);
        const sidebarFontSize = await sideMenu.evaluate(element => getComputedStyle(element).fontSize);
        const defaults = await page.evaluate(() => {
          const html = document.documentElement;
          const attributes = ['width', 'alignment', 'line-height', 'font-size'].map(key => 'data-theme-reader-' + key);
          const values = attributes.map(attribute => html.getAttribute(attribute)!);
          attributes.forEach(attribute => html.removeAttribute(attribute));
          const article = document.querySelector('#content-wrapper div.body')!;
          const style = getComputedStyle(article.querySelector('p')!);
          const baseline = {
            width: article.getBoundingClientRect().width,
            left: article.getBoundingClientRect().left,
            fontSize: parseFloat(style.fontSize),
            lineHeight: parseFloat(style.lineHeight),
          };
          attributes.forEach((attribute, index) => html.setAttribute(attribute, values[index]));
          return baseline;
        });
        expect(originalWidth).toBeCloseTo(defaults.width, 0);
        expect(originalLeft).toBeCloseTo(defaults.left, 0);
        expect(originalStyle).toEqual({ fontSize: defaults.fontSize, lineHeight: defaults.lineHeight });

        for (const menu of [navMenu, sideMenu]) {
          await expect(menu.getByRole('group', { name: 'Width', exact: true }).getByRole('button'))
            .toHaveText(['Full', 'Wide', 'Middle', 'Narrow']);
          await expect(menu.getByRole('group', { name: 'Content alignment', exact: true }).getByRole('button'))
            .toHaveText(['Left', 'Center', 'Right']);
          await expect(menu.getByRole('group', { name: 'Line-height', exact: true }).getByRole('button'))
            .toHaveText(['Wide', 'Middle', 'Compact']);
          await expect(menu.getByRole('group', { name: 'Font size', exact: true }).getByRole('button'))
            .toHaveText(['Small', 'Medium', 'Large', 'X-large']);
        }
        async function expectSelection(setting: string, value: string) {
          for (const menu of [navMenu, sideMenu]) {
            const selected = menu.locator(`[data-theme-reader-setting="${setting}"][aria-pressed="true"]`);
            await expect(selected).toHaveCount(1);
            await expect(selected).toHaveAttribute('data-value', value);
          }
        }
        await expectSelection('width', 'wide');
        await expectSelection('alignment', 'left');
        await expectSelection('line-height', 'middle');
        await expectSelection('font-size', 'medium');

        await navMenu.getByRole('group', { name: 'Width', exact: true }).getByRole('button', { name: 'Full', exact: true }).tap();
        const fullWidth = await articleWidth();
        if (width > 767) expect(fullWidth).toBeGreaterThan(originalWidth);
        for (const [label, cap] of [['Full', Infinity], ['Wide', 800], ['Middle', 600], ['Narrow', 400]] as const) {
          await navMenu.getByRole('group', { name: 'Width', exact: true }).getByRole('button', { name: label, exact: true }).tap();
          await expectSelection('width', label.toLowerCase());
          await expect(article).toHaveCSS('max-width', label === 'Full' ? 'none' : `${cap}px`);
          expect(await articleWidth()).toBeCloseTo(Math.min(fullWidth, cap), 0);
        }
        expect(await page.locator('#content-wrapper').evaluate(element => element.getBoundingClientRect().width))
          .toBeCloseTo(contentWidth, 0);

        const textAlign = await paragraph.evaluate(element => getComputedStyle(element).textAlign);
        for (const [label, fraction] of [['Left', 0], ['Center', 0.5], ['Right', 1]] as const) {
          await sideMenu.getByRole('group', { name: 'Content alignment', exact: true }).getByRole('button', { name: label, exact: true }).tap();
          await expectSelection('alignment', label.toLowerCase());
          const left = await article.evaluate(element => element.getBoundingClientRect().left);
          expect(left).toBeCloseTo(originalLeft + (fullWidth - await articleWidth()) * fraction, 0);
          await expect(paragraph).toHaveCSS('text-align', textAlign);
        }

        for (const [label, ratio] of [['Small', 0.9], ['Medium', 1], ['Large', 1.1], ['X-large', 1.2]] as const) {
          await sideMenu.getByRole('group', { name: 'Font size', exact: true }).getByRole('button', { name: label, exact: true }).tap();
          await expectSelection('font-size', label.toLowerCase());
          expect((await paragraphStyle()).fontSize).toBeCloseTo(originalStyle.fontSize * ratio, 1);
        }
        await expect(sideMenu).toHaveCSS('font-size', sidebarFontSize);

        for (const [label, ratio] of [
          ['Wide', 1.75], ['Middle', originalStyle.lineHeight / originalStyle.fontSize], ['Compact', 1.15],
        ] as const) {
          await navMenu.getByRole('group', { name: 'Line-height', exact: true }).getByRole('button', { name: label, exact: true }).tap();
          await expectSelection('line-height', label.toLowerCase());
          const style = await paragraphStyle();
          expect(style.lineHeight / style.fontSize).toBeCloseTo(ratio, 2);
        }

        for (const menu of [navMenu, sideMenu]) {
          const bounds = await menu.locator('.theme-settings-panel').boundingBox();
          if (!bounds) throw new Error('Settings panel is not visible');
          expect(bounds.x).toBeGreaterThanOrEqual(0);
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
        await page.reload();
        if (width <= 767) await navbar.locator('button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        await expect(navMenu.locator('.theme-settings-panel')).toBeVisible();
        await sideMenu.locator('summary').tap();
        await expect(navMenu.locator('.theme-settings-panel')).toBeVisible();
        await expectSelection('width', 'narrow');
        await expectSelection('alignment', 'right');
        await expectSelection('font-size', 'x-large');
        await expectSelection('line-height', 'compact');
        expect(await articleWidth()).toBeCloseTo(Math.min(fullWidth, 400), 0);
        expect(await article.evaluate(element => element.getBoundingClientRect().left))
          .toBeCloseTo(originalLeft + fullWidth - Math.min(fullWidth, 400), 0);
        expect((await paragraphStyle()).fontSize).toBeCloseTo(originalStyle.fontSize * 1.2, 1);

        for (const [group, label] of [
          ['Width', 'Wide'], ['Content alignment', 'Left'], ['Font size', 'Medium'], ['Line-height', 'Middle'],
        ]) {
          const button = sideMenu.getByRole('group', { name: group, exact: true }).getByRole('button', { name: label, exact: true });
          await button.focus();
          await page.keyboard.press('Space');
          await expect(button).toHaveAttribute('aria-pressed', 'true');
        }
        expect(await articleWidth()).toBeCloseTo(originalWidth, 0);
        expect(await paragraphStyle()).toEqual(originalStyle);
        for (const mode of ['light', 'dark', 'darker']) {
          await navMenu.getByLabel('Theme', { exact: true }).selectOption(mode);
          const contrast = await navMenu.getByRole('group', { name: 'Width', exact: true }).evaluate(group => {
            function luminance(color: string) {
              const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map(channel => {
                const value = Number(channel) / 255;
                return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            }
            let background = getComputedStyle(group).backgroundColor;
            if (background === 'rgba(0, 0, 0, 0)') background = getComputedStyle(group.parentElement!).backgroundColor;
            const foreground = getComputedStyle(group.querySelector('button')!).color;
            const levels = [luminance(background), luminance(foreground)];
            return (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05);
          });
          expect(contrast).toBeGreaterThanOrEqual(4.5);
        }
        expect(errors).toEqual([]);
      });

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
        await expect(navMenu.locator('.theme-settings-panel')).toBeVisible();
        await sideMenu.locator('summary').tap();
        await expect(navMenu.locator('.theme-settings-panel')).toBeVisible();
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

  test('Computer Modern reports stylesheet failure and retries when selected again', async ({ page }) => {
    const url = 'https://cdn.jsdelivr.net/gh/vsalvino/computer-modern@main/fonts/serif.css';
    let attempts = 0;
    await page.route(url, async route => {
      attempts++;
      if (attempts === 1) await route.abort();
      else await route.fulfill({ contentType: 'text/css', body: '/* recovered */' });
    });
    const warning = page.waitForEvent('console', message =>
      message.type() === 'warning' && message.text().includes('Computer Modern stylesheet could not be loaded'));
    await page.goto('/usage.html');
    const menu = page.locator('#navbar-top .theme-settings-menu');
    await menu.locator('summary').click();
    await menu.getByRole('button', { name: 'Computer Modern', exact: true }).click();
    await warning;
    await expect(page.locator('#content-wrapper div.body p').first()).toHaveCSS('font-family', '"Computer Modern Serif", serif');
    await menu.getByRole('button', { name: 'Serif', exact: true }).click();
    await menu.getByRole('button', { name: 'Computer Modern', exact: true }).click();
    await expect.poll(() => attempts).toBe(2);
    await expect(page.locator('#wrd-computer-modern-font')).toHaveCount(1);
  });

  test('Settings panels and buttons remain readable in Light, Dark and Darker modes', async ({ page }) => {
    await page.goto('/usage.html');
    const navMenu = page.locator('#navbar-top .theme-settings-menu');
    const sideMenu = page.locator('#sidebar-wrapper .theme-settings-menu');
    await navMenu.locator('summary').click();
    await sideMenu.locator('summary').click();
    const backgrounds = new Set<string>();

    for (const mode of ['light', 'dark', 'darker']) {
      await navMenu.getByLabel('Theme', { exact: true }).selectOption(mode);
      for (const menu of [navMenu, sideMenu]) {
        const panel = menu.locator('.theme-settings-panel');
        async function expectReadable() {
          const metrics = await panel.evaluate(panel => {
            function rgba(color: string) {
              const values = color.match(/[\d.]+/g)!.map(Number);
              return { rgb: values.slice(0, 3), alpha: values[3] ?? 1 };
            }
            function luminance(rgb: number[]) {
              const [r, g, b] = rgb.map(channel => {
                const value = channel / 255;
                return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            }
            const style = getComputedStyle(panel);
            const backdrop = rgba(style.backgroundColor);
            const contrasts = [panel, ...panel.querySelectorAll('button')].map(element => {
              const style = getComputedStyle(element);
              const background = rgba(style.backgroundColor);
              const blended = background.rgb.map((channel, index) =>
                channel * background.alpha + backdrop.rgb[index] * (1 - background.alpha));
              const levels = [luminance(rgba(style.color).rgb), luminance(blended)];
              return (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05);
            });
            return { background: style.backgroundColor, opaque: backdrop.alpha === 1, contrast: Math.min(...contrasts) };
          });
          expect(metrics.opaque).toBe(true);
          expect(metrics.contrast).toBeGreaterThanOrEqual(4.5);
          return metrics.background;
        }
        backgrounds.add(await expectReadable());
        const button = menu.getByRole('group', { name: 'Width', exact: true }).getByRole('button', { name: 'Full', exact: true });
        const normalBackground = await button.evaluate(element => getComputedStyle(element).backgroundColor);
        await button.hover();
        expect(await button.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(normalBackground);
        await expectReadable();
        await page.mouse.move(0, 0);
        await button.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(button).toBeFocused();
        await expectReadable();
      }
    }
    expect(backgrounds.size).toBe(3);
    await expect(navMenu.locator('.theme-settings-panel')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await page.reload();
    await navMenu.locator('summary').click();
    await expect(navMenu.locator('.theme-settings-panel')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  });

  test.describe('full-column table widening', () => {
    test.use({ hasTouch: true });

    for (const width of [1280, 390, 320]) {
      test(`individual and all-table widening work with centered narrow content at ${width}px`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.setViewportSize({ width, height: width > 767 ? 900 : 844 });
        await page.goto('/usage.html');
        await expect.poll(() => page.locator('.table-wide-toggle').count()).toBeGreaterThan(1);
        const wrappers = page.locator('.table-responsive');
        const count = await wrappers.count();
        const wrapper = wrappers.filter({ hasText: 'Example using a grid table (ReStructuredText)' });
        const controls = wrapper.locator('xpath=preceding-sibling::*[1]');
        const navMenu = page.locator('#navbar-top .theme-settings-menu');
        const sideMenu = page.locator('#sidebar-wrapper .theme-settings-menu');
        if (width <= 767) await page.locator('#navbar-top button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        if (width <= 767) await navMenu.getByRole('button', { name: 'Show left sidebar' }).tap();
        await sideMenu.locator('summary').tap();
        for (const menu of [navMenu, sideMenu]) {
          await expect(menu.getByRole('checkbox', { name: 'Widen all tables', exact: true })).not.toBeChecked();
        }
        await navMenu.getByRole('group', { name: 'Width', exact: true }).getByRole('button', { name: 'Narrow', exact: true }).tap();
        await navMenu.getByRole('group', { name: 'Content alignment', exact: true }).getByRole('button', { name: 'Center', exact: true }).tap();
        const article = page.locator('#content-wrapper div.body');
        const narrowWidth = await article.evaluate(element => element.getBoundingClientRect().width);
        const normalWidths = await wrappers.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width));
        await controls.getByRole('button', { name: 'Widen table', exact: true }).tap();
        await expect(controls.locator('.table-wide-toggle')).toHaveAttribute('aria-expanded', 'true');

        async function expectFullColumn() {
          await expect.poll(() => wrapper.evaluate(element => {
            const column = document.querySelector('#content-wrapper')!;
            const bounds = column.getBoundingClientRect();
            const style = getComputedStyle(column);
            const innerLeft = bounds.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
            const innerRight = bounds.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
            const table = element.getBoundingClientRect();
            return Math.max(Math.abs(table.left - innerLeft), Math.abs(table.right - innerRight));
          })).toBeLessThan(1);
          expect(await page.evaluate(() => document.documentElement.scrollWidth))
            .toBeLessThanOrEqual((await page.viewportSize())!.width + 1);
        }
        await expectFullColumn();
        if (width > 767) {
          expect(await wrapper.evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(narrowWidth + 100);
        }
        for (const alignment of ['Right', 'Left', 'Center']) {
          await navMenu.getByRole('group', { name: 'Content alignment', exact: true }).getByRole('button', { name: alignment, exact: true }).tap();
          await expectFullColumn();
        }
        await navMenu.getByRole('button', { name: 'Hide left sidebar' }).tap();
        await expectFullColumn();
        await navMenu.getByRole('button', { name: 'Show left sidebar' }).tap();
        await expectFullColumn();
        await page.setViewportSize({ width: width > 767 ? 1100 : width - 10, height: 844 });
        await expectFullColumn();
        await page.setViewportSize({ width, height: width > 767 ? 900 : 844 });
        await expectFullColumn();

        await navMenu.getByRole('checkbox', { name: 'Widen all tables', exact: true }).check();
        await expect(sideMenu.getByRole('checkbox', { name: 'Widen all tables', exact: true })).toBeChecked();
        await expect(page.locator('.table-responsive--wide')).toHaveCount(count);
        await expect(page.locator('.table-wide-toggle[aria-expanded="true"]')).toHaveCount(count);
        const widenedWidths = await wrappers.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width));
        widenedWidths.forEach((expanded, index) => expect(expanded).toBeGreaterThanOrEqual(normalWidths[index] - 1));
        await expectFullColumn();
        await controls.getByRole('button', { name: 'Transpose table', exact: true }).tap();
        await expect(wrapper.locator('.table-view-output table')).toBeVisible();
        await expectFullColumn();
        await controls.getByRole('button', { name: 'Show table as an outline', exact: true }).tap();
        await expect(wrapper.locator('.table-outline')).toBeVisible();
        await expectFullColumn();
        await controls.getByRole('button', { name: 'Show table as an outline', exact: true }).tap();
        await controls.getByRole('button', { name: 'Transpose table', exact: true }).tap();
        await controls.getByRole('button', { name: 'Restore table width', exact: true }).tap();
        await expect(wrapper).not.toHaveClass(/table-responsive--wide/);
        await expect(page.locator('.table-responsive--wide')).toHaveCount(count - 1);
        await expect(navMenu.getByRole('checkbox', { name: 'Widen all tables', exact: true })).toBeChecked();
        expect(await wrapper.evaluate(element => element.getBoundingClientRect().width)).toBeLessThanOrEqual(narrowWidth + 1);

        await page.reload();
        if (width <= 767) await page.locator('#navbar-top button.navbar-toggle').tap();
        await navMenu.locator('summary').tap();
        await sideMenu.locator('summary').tap();
        for (const menu of [navMenu, sideMenu]) {
          await expect(menu.getByRole('checkbox', { name: 'Widen all tables', exact: true })).toBeChecked();
        }
        await expect(page.locator('.table-responsive--wide')).toHaveCount(count);
        await expectFullColumn();
        await sideMenu.getByRole('checkbox', { name: 'Widen all tables', exact: true }).focus();
        await page.keyboard.press('Space');
        await expect(navMenu.getByRole('checkbox', { name: 'Widen all tables', exact: true })).not.toBeChecked();
        await expect(page.locator('.table-responsive--wide')).toHaveCount(0);
        await expect(page.locator('.table-wide-toggle[aria-expanded="false"]')).toHaveCount(count);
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
