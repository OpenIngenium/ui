import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import AdminApiKeys from "../../../../src/modules/admin/api-keys/AdminApiKeys.vue";

const localVue = createLocalVue();
localVue.use(Vuex);

const KEYS = [
    {id: 1, description: "Claude Desktop", key_prefix: "ing_mcp_Ab3d", created_by: "admin1", last_used_at: null, createdAt: "2026-01-02T03:04:05Z"},
    {id: 2, description: "CI", key_prefix: "ing_mcp_Zz9y", created_by: "admin2", last_used_at: "2026-02-03T04:05:06Z", createdAt: "2026-01-03T03:04:05Z"}
];

describe("AdminApiKeys.vue", () => {
    let wrapper;
    let fetchApiKeys;
    let deleteApiKey;
    let displayFeedback;

    function build({fetchFails = false, deleteFails = false} = {}) {
        fetchApiKeys = fetchFails ? sinon.stub().rejects(new Error("load failed")) : sinon.stub().resolves();
        deleteApiKey = deleteFails ? sinon.stub().rejects(new Error("delete failed")) : sinon.stub().resolves();
        displayFeedback = sinon.spy();
        wrapper = shallowMount(AdminApiKeys, {
            localVue,
            store: new Vuex.Store({
                getters: {apiKeys: () => KEYS, totalApiKeys: () => 2},
                actions: {fetchApiKeys, deleteApiKey, displayFeedback}
            })
        });
    }

    afterEach(() => wrapper.destroy());

    it("loads the keys with the limit and offset requested by the table", () => {
        build();
        wrapper.vm.tableCallback({sortDirection: "ASC", sortField: undefined, filters: {}, limit: 25, offset: 50});
        expect(fetchApiKeys.lastCall.args[1]).toEqual({limit: 25, offset: 50});
    });

    it("shows the key prefix, never the secret, and 'Never' for a key that was not used", () => {
        build();
        expect(wrapper.vm.rows[0].keyDisplay).toBe("ing_mcp_Ab3d...");
        expect(wrapper.vm.rows[0].lastUsedDisplay).toBe("Never");
        expect(wrapper.vm.rows[1].lastUsedDisplay).not.toBe("Never");
        expect(wrapper.vm.rows[0].elem_id).toBe(1);
        expect(JSON.stringify(wrapper.vm.rows)).not.toContain("key_hash");
    });

    it("opens the edit dialog for the selected key", () => {
        build();
        wrapper.vm.tableEvent({action: "editApiKey", data: wrapper.vm.rows[1]});
        expect(wrapper.vm.showEditModal).toBe(true);
        expect(wrapper.vm.showDeleteModal).toBe(false);
        expect(wrapper.vm.selectedApiKey).toEqual({id: 2, description: "CI"});
    });

    it("opens the delete dialog for the selected key", () => {
        build();
        wrapper.vm.tableEvent({action: "deleteApiKey", data: wrapper.vm.rows[0]});
        expect(wrapper.vm.showDeleteModal).toBe(true);
        expect(wrapper.vm.showEditModal).toBe(false);
        expect(wrapper.vm.selectedApiKey).toEqual({id: 1, description: "Claude Desktop"});
    });

    it("ignores table events it does not know", () => {
        build();
        wrapper.vm.tableEvent({action: "somethingElse", data: wrapper.vm.rows[0]});
        expect(wrapper.vm.showEditModal || wrapper.vm.showDeleteModal).toBe(false);
    });

    it("deletes the confirmed key and reloads the list", async() => {
        build();
        wrapper.setData({showDeleteModal: true, limit: 10, offset: 10});
        await wrapper.vm.onConfirmDelete({id: 2});
        expect(deleteApiKey.lastCall.args[1]).toBe(2);
        expect(wrapper.vm.showDeleteModal).toBe(false);
        expect(fetchApiKeys.lastCall.args[1]).toEqual({limit: 10, offset: 10});
        expect(displayFeedback.called).toBe(false);
    });

    it("shows the error and still reloads when a delete fails", async() => {
        build({deleteFails: true});
        await wrapper.vm.onConfirmDelete({id: 2});
        expect(displayFeedback.lastCall.args[1].type).toBe("error");
        expect(displayFeedback.lastCall.args[1].errorObj.message).toBe("delete failed");
        expect(fetchApiKeys.callCount).toBe(1);
    });

    it("shows the error when the list cannot be loaded", async() => {
        build({fetchFails: true});
        await wrapper.vm.loadApiKeys();
        expect(displayFeedback.lastCall.args[1].errorObj.message).toBe("load failed");
    });

    it("reloads after a key was created or edited, not after a cancel", () => {
        build();
        wrapper.vm.onAddApiKey();
        expect(wrapper.vm.showAddModal).toBe(true);
        wrapper.vm.onCloseAddModal("cancel");
        wrapper.vm.onCloseEditModal("cancel");
        expect(fetchApiKeys.callCount).toBe(0);
        wrapper.vm.onCloseAddModal("submit");
        wrapper.vm.onCloseEditModal("submit");
        expect(fetchApiKeys.callCount).toBe(2);
        expect(wrapper.vm.showAddModal || wrapper.vm.showEditModal).toBe(false);
    });
});
