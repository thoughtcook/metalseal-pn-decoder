/**
 * Simple i18n (Internationalization) System
 * Supports dynamic language switching with localStorage persistence
 */

const I18n = {
    currentLang: 'en',
    translations: {},
    defaultLang: 'en',

    // Initialize i18n system
    async init(translationFile, defaultLang = 'en') {
        this.defaultLang = defaultLang;
        this.translationFile = translationFile;

        // Load saved language preference or use default
        let savedLang = defaultLang;
        try { savedLang = localStorage.getItem('selectedLanguage') || defaultLang; } catch { /* Storage unavailable */ }
        await this.loadLanguage(savedLang);

        // Apply translations to the page
        this.applyTranslations();

        // Setup language switcher if exists
        this.setupLanguageSwitcher();
        // A deep link should render once, with the selected language already loaded.
        window.dispatchEvent(new CustomEvent('translationsReady'));
    },

    // Load translation file
    async loadLanguage(lang) {
        try {
            const response = await fetch(`locales/${this.translationFile}-${lang}.json`);
            if (!response.ok) throw new Error(`Failed to load ${lang}`);

            this.translations = await response.json();
            this.currentLang = lang;
            try { localStorage.setItem('selectedLanguage', lang); } catch { /* Storage unavailable */ }

            // Update HTML lang attribute
            document.documentElement.lang = lang;

            return true;
        } catch (error) {
            console.error(`Error loading language ${lang}:`, error);

            // Fallback to default language
            if (lang !== this.defaultLang) {
                return await this.loadLanguage(this.defaultLang);
            }
            return false;
        }
    },

    // Get translated text
    t(key) {
        return this.translations[key] || key;
    },

    // Apply translations to all elements with data-i18n attribute
    applyTranslations() {
        // Translate elements with data-i18n attribute
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translation = this.t(key);

            // Handle different element types
            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                if (element.type === 'button' || element.type === 'submit') {
                    element.value = translation;
                } else {
                    element.placeholder = translation;
                }
            } else {
                element.textContent = translation;
            }
        });

        // Translate elements with data-i18n-html (allows HTML content)
        document.querySelectorAll('[data-i18n-html]').forEach(element => {
            const key = element.getAttribute('data-i18n-html');
            element.innerHTML = this.t(key);
        });

        // Translate title
        if (this.translations.pageTitle) {
            document.title = this.translations.pageTitle;
        }
    },

    // Switch to a different language
    async switchLanguage(lang) {
        await this.loadLanguage(lang);
        this.applyTranslations();

        // Update active language in switcher
        this.updateLanguageSwitcher();

        // Trigger custom event for other scripts to react
        window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
    },

    // Setup language switcher UI
    setupLanguageSwitcher() {
        const switcher = document.getElementById('language-switcher');
        if (!switcher) return;

        switcher.querySelectorAll('[data-lang]').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const lang = button.getAttribute('data-lang');
                this.switchLanguage(lang);
            });
        });

        this.updateLanguageSwitcher();
    },

    // Update active state in language switcher
    updateLanguageSwitcher() {
        const switcher = document.getElementById('language-switcher');
        if (!switcher) return;

        switcher.querySelectorAll('[data-lang]').forEach(button => {
            const lang = button.getAttribute('data-lang');
            if (lang === this.currentLang) {
                button.classList.add('active');
            } else {
                button.classList.remove('active');
            }
        });
    }
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Check if page has defined which translation file to use
        const translationFile = document.body.getAttribute('data-translation-file');
        if (translationFile) {
            I18n.init(translationFile);
        }
    });
} else {
    const translationFile = document.body.getAttribute('data-translation-file');
    if (translationFile) {
        I18n.init(translationFile);
    }
}
