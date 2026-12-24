import { getSavedLang, saveLang, t, applyStaticTranslations } from './modules/i18n.js';
import { getCsrfToken } from './modules/csrf.js';

document.addEventListener('DOMContentLoaded', () => {
    let lang = getSavedLang();
    const langBtn = document.getElementById('btn-lang-toggle');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const passInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirm-password');
    const submitBtn = document.getElementById('btn-submit');
    const errorBox = document.getElementById('register-error');
    const form = document.getElementById('register-form');

    function applyLang(nextLang) {
        lang = nextLang;
        saveLang(lang);
        applyStaticTranslations(lang);
        document.title = t(lang, 'registerPageTitle');
        if (langBtn) langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
    }

    applyLang(lang);
    langBtn?.addEventListener('click', () => applyLang(lang === 'zh' ? 'en' : 'zh'));

    const rules = {
        length: (val) => val.length >= 8,
        upper: (val) => /[A-Z]/.test(val),
        lower: (val) => /[a-z]/.test(val),
        number: (val) => /[0-9]/.test(val),
        symbol: (val) => /[!@#$%^&*()\-=_+\[\]{}|;:,.<>?]/.test(val),
        match: () => confirmInput.value === passInput.value && passInput.value !== '',
    };

    function showError(msg) {
        errorBox.textContent = msg;
        errorBox.classList.add('visible');
    }

    function clearError() {
        errorBox.textContent = '';
        errorBox.classList.remove('visible');
    }

    function validate() {
        let allValid = true;
        Object.keys(rules).forEach((rule) => {
            const isValid = rules[rule](passInput.value);
            const item = document.querySelector(`[data-rule="${rule}"]`);
            if (isValid) {
                item.classList.add('valid');
                item.querySelector('.check-mark').textContent = '✓';
            } else {
                item.classList.remove('valid');
                item.querySelector('.check-mark').textContent = '○';
                allValid = false;
            }
        });
        const hasIdentity = Boolean(usernameInput.value.trim() && emailInput.value.trim());
        submitBtn.disabled = !(allValid && hasIdentity);
    }

    [usernameInput, emailInput, passInput, confirmInput].forEach((input) => {
        input?.addEventListener('input', () => {
            clearError();
            validate();
        });
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearError();
        submitBtn.disabled = true;
        submitBtn.textContent = t(lang, 'creatingAccountBtn');

        try {
            const formData = new FormData(form);
            const res = await fetch('/register', {
                method: 'POST',
                headers: { 'X-CSRF-Token': getCsrfToken() },
                body: formData,
            });
            const data = await res.json();
            if (res.ok && data.success) {
                window.location.href = '/?showAuth=1';
            } else {
                showError(data.error || t(lang, 'errNetwork'));
                validate();
                submitBtn.textContent = t(lang, 'createAccountBtn');
            }
        } catch {
            showError(t(lang, 'errNetwork'));
            validate();
            submitBtn.textContent = t(lang, 'createAccountBtn');
        }
    });
});
