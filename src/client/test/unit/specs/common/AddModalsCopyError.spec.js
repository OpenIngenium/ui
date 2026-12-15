import { mount } from "@vue/test-utils";
import AddRoleModal from "../../../../src/modules/admin/permissions/AddRoleModal.vue";
import AddProcedureLabelModal from "../../../../src/modules/admin/procedureLabels/AddProcedureLabelModal.vue";
import AddVenueGroupModal from "../../../../src/modules/admin/venue-groups/AddVenueGroupModal.vue";
import AddModal from "../../../../src/modules/admin/venues/AddModal.vue";

const modals = {
    AddRoleModal,
    AddProcedureLabelModal,
    AddVenueGroupModal,
    AddModal
};

describe("Add modals copy error button", () => {
    function build(component) {
        return mount(component, {
            propsData: {showModal: true, prepopulateData: {}},
            mocks: {$store: {getters: {}, state: {}, dispatch: () => Promise.resolve()}},
            stubs: {
                "ing-modal": {template: "<div><slot name=\"title\"/><slot name=\"body\"/><slot name=\"footer\"/></div>"},
                "vue-typeahead-bootstrap": true
            }
        });
    }

    Object.keys(modals).forEach((name) => {
        describe(name, () => {
            it("hides the copy button when there is no error", () => {
                const wrapper = build(modals[name]);
                expect(wrapper.find(".copy-error-button").exists()).toBe(false);
                wrapper.destroy();
            });

            it("offers to copy the error when there is one", async() => {
                const wrapper = build(modals[name]);
                wrapper.setData({errorMessage: "boom"});
                await wrapper.vm.$nextTick();
                expect(wrapper.find(".copy-error-button").props("text")).toBe("Error: boom");
                wrapper.destroy();
            });
        });
    });
});
