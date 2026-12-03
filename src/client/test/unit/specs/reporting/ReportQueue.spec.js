import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import ReportQueue from "../../../../src/modules/reporting/ReportQueue.vue";
import reportApi from "../../../../src/api/report";

const localVue = createLocalVue();
localVue.use(Vuex);

const DENIED = "Only admins or the user who requested the report can abort it.";

const JOBS = [
    {id: "j-alice", state: "waiting", report_type: "PROCEDURE", user: "alice", subject: "procedure p v1", submitted_at: 1},
    {id: "j-bob", state: "active", report_type: "EXECUTION", user: "bob", subject: "execution e", submitted_at: 2, started_at: 3}
];

// Build an unsigned JWT-like token decodable by jwt-decode, to control getUsername() and isAdmin().
function makeJwt(payload) {
    const b64 = (obj) => window.btoa(JSON.stringify(obj)).replace(/=+$/, "");
    return `${b64({alg: "HS256", typ: "JWT"})}.${b64(payload)}.sig`;
}

function flush() {
    return new Promise(resolve => setTimeout(resolve, 0));
}

describe("ReportQueue.vue", () => {
    let wrapper;
    let actions;
    let queueStub;
    let abortStub;

    async function build(username, scopes) {
        document.cookie = `access_token=${makeJwt({username, scopes})}`;
        actions = {displayFeedback: sinon.spy()};
        wrapper = shallowMount(ReportQueue, {
            store: new Vuex.Store({actions}),
            localVue
        });
        await flush();
        return wrapper;
    }

    function abortButtons() {
        return wrapper.findAll("button.btn-danger");
    }

    beforeEach(() => {
        queueStub = sinon.stub(reportApi, "getReportQueue").resolves({data: {jobs: JOBS}});
        abortStub = sinon.stub(reportApi, "abortReportQueueJob").resolves({data: {message: "Job removed from queue."}});
    });

    afterEach(() => {
        if (wrapper) {
            wrapper.destroy();
            wrapper = null;
        }
        queueStub.restore();
        abortStub.restore();
        document.cookie = "access_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    it("lets an admin abort every job", async () => {
        await build("root", [{scope: "admin"}, {scope: "basic"}]);
        const buttons = abortButtons();
        expect(buttons.length).toBe(2);
        expect(buttons.at(0).element.disabled).toBe(false);
        expect(buttons.at(1).element.disabled).toBe(false);
    });

    it("lets the owner abort only their own job", async () => {
        await build("alice", [{scope: "basic"}]);
        const buttons = abortButtons();
        expect(buttons.at(0).element.disabled).toBe(false);
        expect(buttons.at(1).element.disabled).toBe(true);
        expect(buttons.at(1).attributes("title")).toBe(DENIED);
    });

    it("does not let other users abort any job", async () => {
        await build("carol", [{scope: "basic"}]);
        expect(wrapper.vm.canAbort(JOBS[0])).toBe(false);
        expect(wrapper.vm.canAbort(JOBS[1])).toBe(false);
    });

    it("does not treat a job without a user as owned", async () => {
        await build("", [{scope: "basic"}]);
        expect(wrapper.vm.canAbort({id: "j-none", user: ""})).toBe(false);
    });

    it("shows an error and does not call the API when the user may not abort", async () => {
        await build("carol", [{scope: "basic"}]);
        await wrapper.vm.abortJob(JOBS[1]);
        expect(abortStub.called).toBe(false);
        sinon.assert.calledWith(actions.displayFeedback, sinon.match.any, {type: "error", message: DENIED});
    });

    it("calls the API when the owner aborts their job", async () => {
        await build("alice", [{scope: "basic"}]);
        await wrapper.vm.abortJob(JOBS[0]);
        sinon.assert.calledWith(abortStub, "j-alice");
    });
});
