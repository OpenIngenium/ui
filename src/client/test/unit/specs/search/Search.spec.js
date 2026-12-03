import { shallowMount, createLocalVue } from "@vue/test-utils";
import Vuex from "vuex";
import sinon from "sinon";
import Search from "../../../../src/modules/search/Search.vue";
import searchApi from "../../../../src/api/search";

const sandbox = sinon.sandbox.create();

const localVue = createLocalVue();
localVue.use(Vuex);

function makeJwt(payload) {
    const b64 = (obj) => window.btoa(JSON.stringify(obj)).replace(/=+$/, "");
    return `${b64({alg: "HS256", typ: "JWT"})}.${b64(payload)}.sig`;
}

function flush() {
    return new Promise(resolve => setTimeout(resolve, 0));
}

function httpError(status) {
    return Object.assign(new Error(`HTTP ${status}`), {response: {status, data: {}}});
}

const QueryBuilderStub = {
    name: "query-builder",
    data() {
        return {importedRules: {condition: "AND", rules: [{field: "title", operator: "equal", value: "x"}]}};
    },
    render(h) {
        return h("div", {class: "query-builder-stub"});
    }
};

describe("Search.vue", () => {
    let wrapper;
    let displayFeedback;
    const originalUrl = window.location.href;

    function build(scopes = [{scope: "basic", venue_group_id: ""}], search = "") {
        document.cookie = `access_token=${makeJwt({username: "alice", scopes})}`;
        window.history.replaceState({}, "", `${window.location.pathname}${search}`);
        displayFeedback = sinon.spy();
        wrapper = shallowMount(Search, {
            localVue,
            store: new Vuex.Store({actions: {displayFeedback}}),
            stubs: {"query-builder": QueryBuilderStub, "ing-table": true, "save-rule-modal": true, "load-rule-modal": true,
                "spinner-modal": true, "feedback-modal": true}
        });
        return wrapper;
    }

    afterEach(() => {
        wrapper.destroy();
        sandbox.restore();
        window.history.replaceState({}, "", originalUrl);
        document.cookie = "access_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    it("shows the search page to a user with basic", () => {
        build();
        expect(wrapper.find(".alert").exists()).toBe(false);
        expect(wrapper.find(".query-builder-stub").exists()).toBe(true);
    });

    it("shows a permission notice instead of the page without basic", () => {
        build([{scope: "admin", venue_group_id: ""}]);
        expect(wrapper.find(".alert").text()).toContain("You don't have permission");
        expect(wrapper.find(".query-builder-stub").exists()).toBe(false);
    });

    describe("opening a shared saved search (?id=)", () => {
        it("loads the saved rules", async() => {
            const rules = {condition: "OR", rules: [{field: "a", operator: "equal", value: "b"}]};
            sandbox.stub(searchApi, "getQueryBuilder").resolves({data: [{queryBuilderParams: rules}]});
            build(undefined, "?id=q1");
            await flush();
            expect(wrapper.vm.importRules).toEqual(rules);
            expect(displayFeedback.called).toBe(false);
        });

        it("says 'Saved search not found' for a deleted id and keeps the empty rule builder", async() => {
            sandbox.stub(searchApi, "getQueryBuilder").resolves({data: []});
            build(undefined, "?id=gone");
            await flush();
            expect(displayFeedback.calledOnce).toBe(true);
            expect(displayFeedback.firstCall.args[1]).toEqual({type: "warning", messageObj: {message: "Saved search not found."}});
            expect(wrapper.vm.importRules.rules).toEqual([{field: "", operator: "", value: ""}]);
        });

        it("does not throw on a missing data array", async() => {
            sandbox.stub(searchApi, "getQueryBuilder").resolves(null);
            build(undefined, "?id=bad");
            await flush();
            expect(displayFeedback.calledOnce).toBe(true);
            expect(wrapper.vm.importRules.rules).toEqual([{field: "", operator: "", value: ""}]);
        });

        it("shows the permission notice on a 403", async() => {
            sandbox.stub(searchApi, "getQueryBuilder").rejects(httpError(403));
            build(undefined, "?id=q1");
            await flush();
            expect(wrapper.find(".alert").text()).toContain("You don't have permission");
        });

        it("reports other errors in the feedback modal", async() => {
            sandbox.stub(searchApi, "getQueryBuilder").rejects(httpError(500));
            build(undefined, "?id=q1");
            await flush();
            expect(displayFeedback.firstCall.args[1].type).toBe("error");
            expect(wrapper.find(".alert").exists()).toBe(false);
        });

        it("makes no request without an id", async() => {
            const stub = sandbox.stub(searchApi, "getQueryBuilder").resolves({data: []});
            build();
            await flush();
            expect(stub.called).toBe(false);
        });
    });

    describe("search and saved queries", () => {
        it("a 403 on search shows the permission notice", async() => {
            sandbox.stub(searchApi, "searchElasticService").rejects(httpError(403));
            build();
            await wrapper.vm.search();
            await wrapper.vm.$nextTick();
            expect(wrapper.find(".alert").text()).toContain("You don't have permission");
            expect(wrapper.vm.spinner).toBe(false);
        });

        it("a successful search fills the results", async() => {
            sandbox.stub(searchApi, "searchElasticService").resolves({data: {results: [{a: 1}], total: 1}});
            build();
            await wrapper.vm.search();
            expect(wrapper.vm.searchData).toEqual([{a: 1}]);
            expect(wrapper.vm.searchResultCount).toBe(1);
            expect(wrapper.vm.enableReport).toBe(true);
        });

        it("a failing table callback is reported", async() => {
            sandbox.stub(searchApi, "searchElasticService").rejects(httpError(500));
            build();
            await wrapper.vm.tableCallback({limit: 10, offset: 0});
            expect(displayFeedback.firstCall.args[1].type).toBe("error");
            expect(wrapper.vm.spinner).toBe(false);
        });

        it("a 403 when loading the saved queries closes the modal and shows the permission notice", async() => {
            sandbox.stub(searchApi, "getAllQueryBuilder").rejects(httpError(403));
            build();
            await wrapper.vm.getSavedRule();
            expect(wrapper.vm.showLoadRuleModal).toBe(false);
            expect(wrapper.vm.permissionDenied).toBe(true);
        });

        it("loads the saved queries", async() => {
            sandbox.stub(searchApi, "getAllQueryBuilder").resolves({data: [{id: "q1"}]});
            build();
            await wrapper.vm.getSavedRule();
            expect(wrapper.vm.showLoadRuleModal).toBe(true);
            expect(wrapper.vm.savedRules).toEqual([{id: "q1"}]);
        });

        it("refusing to delete someone else's saved query is a message, not a blank page", async() => {
            sandbox.stub(searchApi, "deleteQueryBuilder").rejects(httpError(403));
            build();
            await wrapper.vm.deleteRule({id: "q1"});
            expect(wrapper.vm.permissionDenied).toBe(false);
            expect(displayFeedback.firstCall.args[1].type).toBe("error");
        });

        it("a failing save is reported and a successful save is silent", async() => {
            const save = sandbox.stub(searchApi, "saveQueryBuilder");
            build();
            save.resolves({data: {}});
            await wrapper.vm.saveRule({name: "n", description: "d"});
            expect(displayFeedback.called).toBe(false);
            expect(save.firstCall.args[0].queryBuilderParams.rules[0].field).toBe("title");
            save.rejects(httpError(500));
            await wrapper.vm.saveRule({name: "n", description: "d"});
            expect(displayFeedback.firstCall.args[1].type).toBe("error");
        });
    });
});
