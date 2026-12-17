import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import AddApiKeyModal from "../../../../src/modules/admin/api-keys/AddApiKeyModal.vue";
import EditApiKeyModal from "../../../../src/modules/admin/api-keys/EditApiKeyModal.vue";
import DeleteApiKeyModal from "../../../../src/modules/admin/api-keys/DeleteApiKeyModal.vue";
import AdminApiKeyActionsDropdown from "../../../../src/modules/admin/api-keys/AdminApiKeyActionsDropdown.vue";

const localVue = createLocalVue();
localVue.use(Vuex);

// renders the body and footer slots so the tests can look at what the user would see
const ingModalStub = {
    render(h) {
        return h("div", [this.$slots.title, this.$slots.body, this.$slots.footer]);
    }
};

function store(actions) {
    return new Vuex.Store({actions});
}

describe("AddApiKeyModal.vue", () => {
    let wrapper;

    function build(createApiKey) {
        wrapper = shallowMount(AddApiKeyModal, {
            localVue,
            propsData: {showModal: true},
            store: store({createApiKey}),
            stubs: {"ing-modal": ingModalStub}
        });
    }

    afterEach(() => wrapper.destroy());

    it("cannot be submitted without a description or with a too long one", () => {
        build(sinon.stub().resolves({key: "k"}));
        expect(wrapper.vm.inputValidated).toBe(false);
        wrapper.setData({description: "   "});
        expect(wrapper.vm.inputValidated).toBe(false);
        wrapper.setData({description: "x".repeat(256)});
        expect(wrapper.vm.inputValidated).toBe(false);
        wrapper.setData({description: "x".repeat(255)});
        expect(wrapper.vm.inputValidated).toBe(true);
    });

    it("does not call the server for an invalid description", async() => {
        const createApiKey = sinon.stub().resolves({key: "k"});
        build(createApiKey);
        await wrapper.vm.submit();
        expect(createApiKey.called).toBe(false);
    });

    it("creates the key with the trimmed description and shows the secret once", async() => {
        const createApiKey = sinon.stub().resolves({id: 1, key: "ing_mcp_secret"});
        build(createApiKey);
        wrapper.setData({description: "  Claude Desktop  "});
        await wrapper.vm.submit();
        expect(createApiKey.lastCall.args[1]).toBe("Claude Desktop");
        expect(wrapper.vm.createdKey).toBe("ing_mcp_secret");
        expect(wrapper.find("#api-key-value").element.value).toBe("ing_mcp_secret");
        expect(wrapper.text()).toContain("will not be shown again");
    });

    it("forgets the secret and asks for a reload when it is closed after a key was created", async() => {
        build(sinon.stub().resolves({id: 1, key: "ing_mcp_secret"}));
        wrapper.setData({description: "d"});
        await wrapper.vm.submit();
        wrapper.vm.close();
        expect(wrapper.emitted("close")[0]).toEqual(["submit"]);
        expect(wrapper.vm.createdKey).toBe("");
        expect(wrapper.vm.description).toBe("");
    });

    it("reports a cancel when nothing was created", () => {
        build(sinon.stub().resolves({key: "k"}));
        wrapper.vm.close();
        expect(wrapper.emitted("close")[0]).toEqual(["cancel"]);
    });

    it("shows the server error and no key when creating fails", async() => {
        build(sinon.stub().rejects(new Error("description is required")));
        wrapper.setData({description: "d"});
        await wrapper.vm.submit();
        expect(wrapper.vm.errorMessage).toBe("description is required");
        expect(wrapper.vm.createdKey).toBe("");
        expect(wrapper.vm.submitting).toBe(false);
    });

    it("does not create a second key while the first request is running", async() => {
        let release;
        const createApiKey = sinon.stub().returns(new Promise((resolve) => { release = resolve; }));
        build(createApiKey);
        wrapper.setData({description: "d"});
        const first = wrapper.vm.submit();
        wrapper.vm.submit();
        release({key: "k"});
        await first;
        expect(createApiKey.callCount).toBe(1);
    });

    it("copies the key and reports it", async() => {
        const writeText = sinon.stub().resolves();
        Object.defineProperty(navigator, "clipboard", {value: {writeText}, configurable: true});
        build(sinon.stub().resolves({key: "ing_mcp_secret"}));
        wrapper.setData({description: "d"});
        await wrapper.vm.submit();
        await wrapper.vm.copy();
        expect(writeText.calledWith("ing_mcp_secret")).toBe(true);
        expect(wrapper.vm.copyLabel).toBe("Copied");
        Object.defineProperty(navigator, "clipboard", {value: undefined, configurable: true});
    });
});

describe("EditApiKeyModal.vue", () => {
    let wrapper;

    function build(editApiKey) {
        wrapper = shallowMount(EditApiKeyModal, {
            localVue,
            propsData: {showModal: true, prepopulateData: {id: 4, description: "old"}},
            store: store({editApiKey}),
            stubs: {"ing-modal": ingModalStub}
        });
    }

    afterEach(() => wrapper.destroy());

    it("starts with the current description and saves the trimmed new one", async() => {
        const editApiKey = sinon.stub().resolves({});
        build(editApiKey);
        expect(wrapper.vm.description).toBe("old");
        wrapper.setData({description: " new "});
        await wrapper.vm.submit();
        expect(editApiKey.lastCall.args[1]).toEqual({apiKeyId: 4, description: "new"});
        expect(wrapper.emitted("close")[0]).toEqual(["submit"]);
    });

    it("does not save a blank description", async() => {
        const editApiKey = sinon.stub().resolves({});
        build(editApiKey);
        wrapper.setData({description: " "});
        await wrapper.vm.submit();
        expect(editApiKey.called).toBe(false);
    });

    it("stays open and shows the error when saving fails", async() => {
        build(sinon.stub().rejects(new Error("API key not found")));
        await wrapper.vm.submit();
        expect(wrapper.vm.errorMessage).toBe("API key not found");
        expect(wrapper.emitted("close")).toBeUndefined();
    });

    it("takes over the description of the next key it is opened for", async() => {
        build(sinon.stub().resolves({}));
        wrapper.setData({errorMessage: "old error"});
        wrapper.setProps({prepopulateData: {id: 5, description: "other"}});
        await wrapper.vm.$nextTick();
        expect(wrapper.vm.description).toBe("other");
        expect(wrapper.vm.errorMessage).toBe("");
    });

    it("cancel closes without saving", () => {
        build(sinon.stub().resolves({}));
        wrapper.vm.cancel();
        expect(wrapper.emitted("close")[0]).toEqual(["cancel"]);
    });
});

describe("DeleteApiKeyModal.vue", () => {
    function build() {
        return shallowMount(DeleteApiKeyModal, {
            propsData: {showModal: true, prepopulateData: {id: 7, description: "CI"}},
            stubs: {"ing-modal": ingModalStub}
        });
    }

    it("names the key and confirms it by id", () => {
        const wrapper = build();
        expect(wrapper.text()).toContain("CI");
        wrapper.vm.submit();
        expect(wrapper.emitted("confirm")[0]).toEqual([{id: 7}]);
    });

    it("closes without confirming", () => {
        const wrapper = build();
        wrapper.vm.close();
        expect(wrapper.emitted("close").length).toBe(1);
        expect(wrapper.emitted("confirm")).toBeUndefined();
    });
});

describe("AdminApiKeyActionsDropdown.vue", () => {
    it("emits edit and delete events carrying the row", () => {
        const row = {id: 3, description: "d"};
        const wrapper = shallowMount(AdminApiKeyActionsDropdown, {propsData: {data: row}});
        expect(wrapper.vm.editApiKey).toEqual({action: "editApiKey", data: row});
        expect(wrapper.vm.deleteApiKey).toEqual({action: "deleteApiKey", data: row});
        wrapper.destroy();
    });

    it("closes when the user clicks elsewhere", () => {
        const wrapper = shallowMount(AdminApiKeyActionsDropdown, {attachToDocument: true, propsData: {data: {id: 1}}});
        wrapper.setData({showDropdown: true});
        document.body.click();
        expect(wrapper.vm.showDropdown).toBe(false);
        wrapper.destroy();
    });
});
