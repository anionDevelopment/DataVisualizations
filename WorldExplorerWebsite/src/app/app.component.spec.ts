import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { countryHighlights } from './modules/country-highlight/country-highlight';
import { codeunitCommitId } from './modules/codeunit-information/codeunit-commit-id';
import { codeunitVersion } from './modules/codeunit-information/codeunit-version';
import { runtimeConfigurationAddress } from './modules/runtime-configuration/runtime-configuration';

/** A storage which only exists in the memory of the test. */
function createInMemoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length(): number {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key: string) => items.get(key) ?? null,
    key: (index: number) => [...items.keys()][index] ?? null,
    removeItem: (key: string) => {
      items.delete(key);
    },
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe('AppComponent', () => {

  let fixture: ComponentFixture<AppComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    // The color-scheme-toggle-button keeps the chosen mode in the localStorage, which the test-environment does not provide.
    // Every test gets an empty one, so that it starts without a chosen mode and does not depend on another test.
    vi.stubGlobal('localStorage', createInMemoryStorage());
    document.documentElement.removeAttribute('data-theme');
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('shows its title in the toolbar', () => {
    const toolbar: HTMLElement | null = element.querySelector('mat-toolbar');

    expect(toolbar?.textContent).toContain('WorldExplorer');
  });

  it('shows the globe', () => {
    const globe: HTMLElement | null = element.querySelector('app-globe svg');

    expect(globe).not.toBeNull();
  });

  it('has the menu closed initially', () => {
    const menu: HTMLElement | null = element.querySelector('mat-sidenav');

    expect(menu?.classList).not.toContain('mat-drawer-opened');
  });

  it('opens the menu when the menu-button is clicked', async () => {
    const menuButton = element.querySelector('button[aria-label="Open the menu"]') as HTMLButtonElement;

    menuButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelector('mat-sidenav')?.classList).toContain('mat-drawer-opened');
  });

  async function clickMenuButton(): Promise<void> {
    (element.querySelector('button[aria-label="Open the menu"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function isMenuOpened(): boolean {
    return element.querySelector('mat-sidenav')?.classList.contains('mat-drawer-opened') ?? false;
  }

  it('keeps the menu open when the globe is clicked', async () => {
    await clickMenuButton();

    (element.querySelector('app-globe svg') as SVGSVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(isMenuOpened()).toBe(true);
  });

  it('keeps the menu open when the escape-key is pressed', async () => {
    await clickMenuButton();

    element.querySelector('mat-sidenav')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(isMenuOpened()).toBe(true);
  });

  it('closes the menu when the menu-button is clicked again', async () => {
    await clickMenuButton();

    await clickMenuButton();

    expect(isMenuOpened()).toBe(false);
  });

  it('shows the content without a backdrop while the menu is open, so that the globe can still be used', async () => {
    await clickMenuButton();

    expect(element.querySelector('.mat-drawer-backdrop.mat-drawer-shown')).toBeNull();
  });

  function tabLabels(): HTMLElement[] {
    return Array.from(element.querySelectorAll('[role="tab"]'));
  }

  it('has a tab with the globe and a tab with the table', () => {
    expect(tabLabels().map(tab => tab.textContent?.trim())).toEqual(['Globe', 'Table']);
  });

  it('shows the globe and not the table initially', () => {
    expect(element.querySelector('app-globe')).not.toBeNull();
    expect(element.querySelector('app-country-table')).toBeNull();
  });

  it('shows the table when its tab is selected', async () => {
    tabLabels()[1].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelector('app-country-table')).not.toBeNull();
  });

  it('follows the color-scheme of the operating-system initially', () => {
    const systemButton = element.querySelector('mat-toolbar ngx-darkmode-toggle-button mat-button-toggle[value="system"]');

    expect(systemButton?.classList).toContain('mat-button-toggle-checked');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('applies the dark color-scheme immediately when it is chosen', () => {
    const darkButton = element.querySelector('mat-toolbar ngx-darkmode-toggle-button mat-button-toggle[value="dark"] button') as HTMLButtonElement;

    darkButton.click();
    fixture.detectChanges();
    TestBed.tick();

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  /** Answers the request of the runtime-configuration with a configuration which has the given imprint. */
  function deliverRuntimeConfiguration(imprintUrl: string | null): void {
    TestBed.inject(HttpTestingController).expectOne(runtimeConfigurationAddress).flush({ imprintUrl });
    fixture.detectChanges();
  }

  function imprintLink(): HTMLAnchorElement | null {
    return element.querySelector('mat-sidenav a[mat-list-item]');
  }

  it('links the imprint in the menu if the installation has one', () => {
    deliverRuntimeConfiguration('https://example.com/imprint');

    expect(imprintLink()?.textContent?.trim()).toBe('Impressum');
    expect(imprintLink()?.getAttribute('href')).toBe('https://example.com/imprint');
  });

  it('shows no imprint in the menu if the installation has none', () => {
    deliverRuntimeConfiguration(null);

    expect(imprintLink()).toBeNull();
  });

  it('shows the version and the commit of the application in the menu', () => {
    const version: HTMLElement | null = element.querySelector('mat-sidenav .application-version');

    expect(version?.textContent?.trim()).toBe(`v${codeunitVersion} (${codeunitCommitId})`);
  });

  it('opens the dialog "Data-sources" when its entry in the menu is clicked', async () => {
    const entry = Array.from(element.querySelectorAll('mat-sidenav button[mat-list-item]')).find(button => button.textContent?.trim() === 'Data-sources') as HTMLButtonElement;

    entry.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.querySelector('app-data-sources-dialog')).not.toBeNull();
  });

  it('offers the highlights in a dropdown of the menu with "None" chosen initially and without legend', async () => {
    // The dropdown shows the label of the chosen option only after its options are rendered.
    await fixture.whenStable();
    fixture.detectChanges();

    const select = element.querySelector('mat-sidenav mat-select');

    expect(select?.textContent?.trim()).toBe('None');
    expect(element.querySelector('mat-sidenav .highlight-legend')).toBeNull();
  });

  it('shows the legend of the chosen highlight below the dropdown', () => {
    fixture.componentInstance.highlight.set(countryHighlights[2]);
    fixture.detectChanges();

    expect(element.querySelector('mat-sidenav .highlight-legend')?.textContent?.trim()).toBe('Red: smallest population, blue: largest population');
  });
});
