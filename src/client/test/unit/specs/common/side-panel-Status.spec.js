import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import Status from "../../../../src/modules/common/side-panel/Status.vue";

const localVue = createLocalVue();
localVue.use(Vuex);

function makeJwt(payload) {
    const b64 = (obj) => window.btoa(JSON.stringify(obj)).replace(/=+$/, "");
    return `${b64({alg: "HS256", typ: "JWT"})}.${b64(payload)}.sig`;
}

describe("side-panel Status.vue as-run review buttons", () => {
    let wrapper;
    let clock;

    function build(scopes, status, isAsRun = true) {
        document.cookie = `access_token=${makeJwt({username: "alice", scopes})}`;
        wrapper = shallowMount(Status, {
            localVue,
            propsData: {isAsRun},
            store: new Vuex.Store({
                getters: {
                    execution: () => ({status, test_conductors: [], reviewers: [], transitions: []}),
                    executionOpen: () => false,
                    reviewers: () => [],
                    redlineApprovers: () => [],
                    testConductor: () => "tc",
                    isTestConductor: () => false,
                    participants: () => [],
                    isPending: () => false
                },
                actions: {changeExecutionStatus: sinon.spy()}
            }),
            stubs: {"ing-modal": true, "participants-modal": true, "report-submitted-modal": true}
        });
    }

    function labels() {
        return wrapper.findAll("button").wrappers.map(b => b.text().trim());
    }

    beforeEach(() => {
        clock = sinon.useFakeTimers();
    });

    afterEach(() => {
        wrapper.destroy();
        clock.restore();
        document.cookie = "access_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    const executor = [{scope: "basic", venue_group_id: ""}, {scope: "execute:sit", venue_group_id: "g1"}];
    const admin = [{scope: "basic", venue_group_id: ""}, {scope: "admin", venue_group_id: ""}];
    const reader = [{scope: "basic", venue_group_id: ""}, {scope: "author", venue_group_id: ""}];

    it("offers Approve As-Run on a CLOSED execution to an executor and to an admin, not to a reader", () => {
        build(executor, "CLOSED");
        expect(labels()).toContain("Approve As-Run");
        wrapper.destroy();
        build(admin, "CLOSED");
        expect(labels()).toContain("Approve As-Run");
        wrapper.destroy();
        build(reader, "CLOSED");
        expect(labels()).not.toContain("Approve As-Run");
        expect(labels()).toContain("Save as PDF");
    });

    it("offers Complete Closeout and Undo As-Run Approval on an IN_REVIEW execution to an executor only", () => {
        build(executor, "IN_REVIEW");
        expect(labels()).toContain("Complete Closeout");
        expect(labels()).toContain("Undo As-Run Approval");
        wrapper.destroy();
        build(reader, "IN_REVIEW");
        expect(labels()).not.toContain("Complete Closeout");
        expect(labels()).not.toContain("Undo As-Run Approval");
    });

    it("keeps Unfinalize admin-only", () => {
        const unfinalizeButton = () => wrapper.findAll("button.btn-default span.glyphicon-exclamation-sign").length;
        build(admin, "FINALIZED");
        expect(unfinalizeButton()).toBe(1);
        wrapper.destroy();
        build(executor, "FINALIZED");
        expect(unfinalizeButton()).toBe(0);
    });

    it("never shows the review buttons outside the as-run page", () => {
        build(executor, "CLOSED", false);
        expect(labels()).not.toContain("Approve As-Run");
    });
});
