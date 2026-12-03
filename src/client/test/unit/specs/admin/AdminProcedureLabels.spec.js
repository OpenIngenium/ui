import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import AdminProcedureLabels from "../../../../src/modules/admin/procedureLabels/AdminProcedureLabels.vue";

const localVue = createLocalVue();
localVue.use(Vuex);

describe("AdminProcedureLabels.vue name filter", () => {
    let wrapper;
    let getLabels;

    beforeEach(() => {
        getLabels = sinon.spy();
        wrapper = shallowMount(AdminProcedureLabels, {
            localVue,
            store: new Vuex.Store({
                getters: {labels: () => [], totalLabels: () => 0, isPending: () => false},
                actions: {getLabels, deleteLabel: sinon.spy(), setPending: sinon.spy()}
            })
        });
    });

    afterEach(() => wrapper.destroy());

    it("sends the name filter as procedure_label_name (the parameter core reads)", () => {
        wrapper.vm.tableCallback({sortDirection: "ASC", sortField: "name", filters: {name: {value: "abc"}}, limit: 10, offset: 20});
        expect(getLabels.lastCall.args[1]).toEqual({limit: 10, offset: 20, procedure_label_name: "abc", sort: "ASC", sortBy: "name"});
        expect(getLabels.lastCall.args[1].name).toBeUndefined();
    });

    it("sends no name when the filter is empty", () => {
        wrapper.vm.tableCallback({sortDirection: "ASC", sortField: "name", filters: {}, limit: 10, offset: 0});
        expect(getLabels.lastCall.args[1].procedure_label_name).toBeNull();
    });

    it("keeps the filter when reloading after an add or a delete", async() => {
        wrapper.setData({filters: {name: {value: "xyz"}}, limit: 10, offset: 10});
        wrapper.vm.onCloseAddProcedureLabelModal("submit");
        wrapper.vm.onCloseDeleteProcedureLabelModal("submit");
        await wrapper.vm.onDeleteVenueModal({label_id: "l1"});
        for (const call of getLabels.getCalls()) {
            expect(call.args[1]).toEqual({limit: 10, offset: 10, procedure_label_name: "xyz"});
        }
        expect(getLabels.callCount).toBe(3);
    });
});
