const inquiryPrefix = 'slimgym.demo.inquiry.';
const newsPrefix = 'slimgym.demo.news.';
const editorKey = 'slimgym.demo.editor';

const inquiryForm = document.querySelector('#inquiry-form');
const inquiryStatus = document.querySelector('#inquiry-status');
const newsForm = document.querySelector('#news-form');
const newsPosts = document.querySelector('#news-posts');
const newsStatus = document.querySelector('#news-status');
const editorSignIn = document.querySelector('#editor-sign-in');
const editorHeading = document.querySelector('#editor-heading');
const editorTools = document.querySelector('#editor-tools');
const editorStatus = document.querySelector('#editor-status');
const inbox = document.querySelector('#inquiry-inbox');

function saveEntry(prefix, title, body) {
    const entry = { title, body, createdAt: Date.now() };
    localStorage.setItem(prefix + crypto.randomUUID(), JSON.stringify(entry));
}

function readEntries(prefix) {
    const entries = [];
    for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (key?.startsWith(prefix)) {
            const saved = localStorage.getItem(key);
            if (saved !== null) {
                entries.push(JSON.parse(saved));
            }
        }
    }
    return entries.sort((first, second) => second.createdAt - first.createdAt);
}

function renderEntries(container, prefix, headingTag) {
    const entries = readEntries(prefix);
    const articles = entries.map(entry => {
        const article = document.createElement('article');
        const heading = document.createElement(headingTag);
        const body = document.createElement('p');

        article.className = 'demo-entry';
        heading.textContent = entry.title;
        body.textContent = entry.body;
        article.append(heading, body);
        return article;
    });
    container.replaceChildren(...articles);
}

function renderNews() {
    try {
        renderEntries(newsPosts, newsPrefix, 'h3');
        newsStatus.textContent = '';
    } catch {
        newsPosts.replaceChildren();
        newsStatus.textContent = 'Saved demo posts could not be loaded.';
    }
}

function renderInbox() {
    try {
        renderEntries(inbox, inquiryPrefix, 'h4');
        if (!inbox.hasChildNodes()) {
            inbox.textContent = 'No demo inquiries yet.';
        }
    } catch {
        inbox.textContent = 'The demo inbox could not be loaded.';
    }
}

function isEditor() {
    return sessionStorage.getItem(editorKey) === 'active';
}

function showEditor(active) {
    editorSignIn.hidden = active;
    editorTools.hidden = !active;
    if (active) {
        renderInbox();
    } else {
        inbox.replaceChildren();
        newsForm.reset();
    }
}

inquiryForm.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(inquiryForm);
    const name = fields.get('name').trim();
    const question = fields.get('question').trim();
    if (!name || !question) {
        inquiryStatus.textContent = 'Enter a fictional name and a question.';
        return;
    }

    try {
        saveEntry(inquiryPrefix, name, question);
    } catch {
        inquiryStatus.textContent = 'The inquiry could not be saved. Try again with browser storage enabled.';
        return;
    }

    inquiryForm.reset();
    inquiryStatus.textContent = 'Inquiry saved to this browser’s demo inbox.';
    if (!editorTools.hidden) {
        renderInbox();
    }
});

editorSignIn.addEventListener('click', () => {
    try {
        sessionStorage.setItem(editorKey, 'active');
        showEditor(true);
        editorStatus.textContent = '';
        editorHeading.focus();
    } catch {
        editorStatus.textContent = 'Editor mode could not be opened. Allow browser storage and try again.';
    }
});

document.querySelector('#editor-sign-out').addEventListener('click', () => {
    try {
        sessionStorage.removeItem(editorKey);
        showEditor(false);
        editorStatus.textContent = 'Demo editor mode closed.';
        editorSignIn.focus();
    } catch {
        editorStatus.textContent = 'Editor mode could not be closed. Allow browser storage and try again.';
    }
});

newsForm.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(newsForm);
    const title = fields.get('title').trim();
    const body = fields.get('content').trim();

    try {
        if (!isEditor()) {
            editorStatus.textContent = 'Open the demo editor profile to publish an update.';
            return;
        }
        if (!title || !body) {
            editorStatus.textContent = 'Enter a title and an update.';
            return;
        }
        saveEntry(newsPrefix, title, body);
    } catch {
        editorStatus.textContent = 'The update could not be published. Try again with browser storage enabled.';
        return;
    }

    newsForm.reset();
    editorStatus.textContent = 'Update published in this browser profile.';
    renderNews();
});

window.addEventListener('storage', event => {
    if (event.storageArea !== localStorage) {
        return;
    }
    if (event.key === null || event.key.startsWith(newsPrefix)) {
        renderNews();
    }
    if (!editorTools.hidden && (event.key === null || event.key.startsWith(inquiryPrefix))) {
        renderInbox();
    }
});

inquiryForm.hidden = false;
renderNews();
try {
    showEditor(isEditor());
} catch {
    editorStatus.textContent = 'Editor mode is unavailable when browser storage is disabled.';
}
