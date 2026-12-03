import { shallowMount } from "@vue/test-utils";
import ChangeStatusModal from "../../../../src/modules/admin/venues/ChangeStatusModal.vue";

describe("ChangeStatusModal.vue", () => {
    function build(status) {
        return shallowMount(ChangeStatusModal, {
            propsData: {showModal: true, prepopulateData: {venueId: "v1", status}},
            stubs: {"ing-modal": {render(h) { return h("div"); }}}
        });
    }

    it("confirms the venue's current status when the selection is left unchanged", () => {
        const wrapper = build("DOWN");
        wrapper.vm.submit();
        expect(wrapper.emitted("confirm")[0]).toEqual([{status: "DOWN"}]);
    });

    it("confirms the selected status", () => {
        const wrapper = build("DOWN");
        wrapper.vm.currentStatus = "AVAILABLE";
        expect(wrapper.vm.currentStatus).toBe("AVAILABLE");
        wrapper.vm.submit();
        expect(wrapper.emitted("confirm")[0]).toEqual([{status: "AVAILABLE"}]);
    });

    it("forgets the previous selection when it is opened for another venue", async() => {
        const wrapper = build("DOWN");
        wrapper.vm.currentStatus = "RETIRED";
        wrapper.setProps({prepopulateData: {venueId: "v2", status: "UNKNOWN"}});
        await wrapper.vm.$nextTick();
        expect(wrapper.vm.currentStatus).toBe("UNKNOWN");
        wrapper.vm.submit();
        expect(wrapper.emitted("confirm")[0]).toEqual([{status: "UNKNOWN"}]);
    });
});
