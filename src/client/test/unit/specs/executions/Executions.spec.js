import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import Executions from "../../../../src/modules/executions/Executions.vue";

const localVue = createLocalVue();
localVue.use(Vuex);

function makeJwt(payload) {
    const b64 = (obj) => window.btoa(JSON.stringify(obj)).replace(/=+$/, "");
    return `${b64({alg: "HS256", typ: "JWT"})}.${b64(payload)}.sig`;
}

describe("Executions.vue Import button", () => {
    let wrapper;

    function build(scopes) {
        document.cookie = `access_token=${makeJwt({username: "alice", scopes})}`;
        wrapper = shallowMount(Executions, {
            localVue,
            store: new Vuex.Store({
                getters: {
                    executions: () => [],
                    executionsCount: () => 0,
                    isPending: () => false,
                    importingExecution: () => false
                },
                actions: {
                    fetchExecutions: sinon.spy(),
                    setPending: sinon.spy(),
                    displayFeedback: sinon.spy()
                }
            })
        });
        return wrapper;
    }

    function importButton() {
        return wrapper.findAll("button").wrappers.filter(b => b.text().includes("Import"));
    }

    afterEach(() => {
        wrapper.destroy();
        document.cookie = "access_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    it("is shown to a user with an execute scope", () => {
        build([{scope: "basic", venue_group_id: ""}, {scope: "execute:wsts", venue_group_id: "g1"}]);
        expect(importButton().length).toBe(1);
    });

    it("is shown to a user with config_mgmt", () => {
        build([{scope: "basic", venue_group_id: ""}, {scope: "config_mgmt", venue_group_id: ""}]);
        expect(importButton().length).toBe(1);
    });

    it("is hidden from a user with only basic, admin or author", () => {
        build([{scope: "basic", venue_group_id: ""}, {scope: "admin", venue_group_id: ""}, {scope: "author", venue_group_id: ""}]);
        expect(importButton().length).toBe(0);
        expect(wrapper.text()).toContain("Report");
    });
});
