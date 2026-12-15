function legacyCopy(text) {
    const previouslyFocused = document.activeElement;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    document.body.appendChild(textarea);
    textarea.select();
    try {
        return document.execCommand("copy");
    } catch (e) {
        return false;
    } finally {
        document.body.removeChild(textarea);
        if (previouslyFocused && previouslyFocused.focus) {
            previouslyFocused.focus();
        }
    }
}

export function copyToClipboard(text) {
    const value = text === undefined || text === null ? "" : `${text}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(value).then(() => true, () => legacyCopy(value));
    }
    return Promise.resolve(legacyCopy(value));
}

export default copyToClipboard;
