import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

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
});
