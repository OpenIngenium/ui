import { shallowMount } from "@vue/test-utils";
import sinon from "sinon";
import UpdateButton from "../../../../src/modules/project-config/common/UpdateButton.vue";

describe("UpdateButton.vue", () => {
    function build(can) {
        const $can = sinon.stub().returns(can);
        const wrapper = shallowMount(UpdateButton, {
            propsData: {data: {dictionary_version: "1.2.3"}},
            mocks: {$can}
        });
        return {wrapper, $can};
    }

    it("is disabled without the config_mgmt ability", () => {
        const {wrapper, $can} = build(false);

        expect(wrapper.find("button").attributes("disabled")).toBeDefined();
        expect($can.calledWith("update", "Configuration_Management")).toBe(true);
        wrapper.destroy();
    });

    it("is enabled with the config_mgmt ability and emits the update event", async() => {
        const {wrapper} = build(true);
        const button = wrapper.find("button");

        expect(button.attributes("disabled")).toBeUndefined();
        await button.trigger("click");
        expect(wrapper.emitted("tableEvent")[0]).toEqual([{action: "updateVersion", data: "1.2.3"}]);
        wrapper.destroy();
    });
});
