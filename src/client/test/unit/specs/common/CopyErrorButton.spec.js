import { mount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import CopyErrorButton from "../../../../src/modules/common/CopyErrorButton.vue";
import FeedbackModal from "../../../../src/modules/common/FeedbackModal.vue";

describe("CopyErrorButton.vue", () => {
    let original;
    let originalExec;

    function setClipboard(value) {
        Object.defineProperty(navigator, "clipboard", {value, configurable: true});
    }

    beforeEach(() => {
        original = navigator.clipboard;
        originalExec = document.execCommand;
    });

    afterEach(() => {
        setClipboard(original);
        document.execCommand = originalExec;
    });

    it("copies the given text to the clipboard", async() => {
        const writeText = jasmine.createSpy("writeText").and.returnValue(Promise.resolve());
        setClipboard({writeText});
        const wrapper = mount(CopyErrorButton, {propsData: {text: "boom"}});
        await wrapper.vm.copy();
        expect(writeText).toHaveBeenCalledWith("boom");
        expect(wrapper.text()).toContain("Copied");
        wrapper.destroy();
    });

    it("falls back to execCommand when the clipboard API is unavailable", async() => {
        setClipboard(undefined);
        document.execCommand = jasmine.createSpy("execCommand").and.returnValue(true);
        const wrapper = mount(CopyErrorButton, {propsData: {text: "boom"}});
        await wrapper.vm.copy();
        expect(document.execCommand).toHaveBeenCalledWith("copy");
        expect(wrapper.text()).toContain("Copied");
        wrapper.destroy();
    });

    it("shows a failure state when copying fails", async() => {
        setClipboard({writeText: () => Promise.reject(new Error("denied"))});
        document.execCommand = () => false;
        const wrapper = mount(CopyErrorButton, {propsData: {text: "boom"}});
        await wrapper.vm.copy();
        expect(wrapper.text()).toContain("Copy failed");
        wrapper.destroy();
    });

    it("is disabled when there is no text", () => {
        const wrapper = mount(CopyErrorButton, {propsData: {text: ""}});
        expect(wrapper.find("button").attributes("disabled")).toBeTruthy();
        wrapper.destroy();
    });
});

describe("FeedbackModal.vue copy button", () => {
    function build(feedbackType, feedbackObject) {
        const localVue = createLocalVue();
        localVue.use(Vuex);
        const store = new Vuex.Store({
            getters: {
                feedbackObject: () => feedbackObject,
                feedbackType: () => feedbackType,
                showFeedbackModal: () => true
            },
            actions: {toggleFeedbackModal: () => {}}
        });
        return mount(FeedbackModal, {
            localVue,
            store,
            stubs: {"ing-modal": {template: "<div><slot name=\"title\"/><slot name=\"body\"/><slot name=\"footer\"/></div>"}}
        });
    }

    it("builds the full error text from message and details", () => {
        const wrapper = build("error", {message: "it's bad", details: ["a", "b"]});
        expect(wrapper.vm.fullErrorText).toBe("Message: its bad\n\nDetails:\na\nb");
        expect(wrapper.find(".copy-error-button").exists()).toBe(true);
    });

    it("serializes object details as JSON", () => {
        const wrapper = build("error", {message: "bad", details: {code: 42}});
        expect(wrapper.vm.fullErrorText).toBe(`Message: bad\n\nDetails:\n${JSON.stringify({code: 42}, null, 2)}`);
    });

    it("omits empty details", () => {
        const wrapper = build("warning", {message: "careful", details: {}});
        expect(wrapper.vm.fullErrorText).toBe("Message: careful");
    });

    it("does not show the copy button for success", () => {
        const wrapper = build("success", {message: "ok", procedureId: 1, version: 2});
        expect(wrapper.find(".copy-error-button").exists()).toBe(false);
    });
});
