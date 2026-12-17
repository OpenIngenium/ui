<template>
    <div id="admin-spa">
        <div class="container">
            <div class="row">
                <sidebar></sidebar>
                <div class="col-sm-9 col-md-10">

                    <button
                        type="button"
                        class="btn btn-default right-toolbar"
                        @click="onAddApiKey">
                        <i class="glyphicon glyphicon-plus"></i>&nbsp;Add API Key
                    </button>

                    <h2>
                        <span class="glyphicon glyphicon-console"></span>
                        Manage API Keys
                    </h2>
                    <p class="help-block">
                        API keys let AI assistants connect to Ingenium's MCP servers (read-only, basic access). One key works for every MCP server.
                        A key is shown only once, when it is created.
                    </p>

                    <ing-table
                        tableId="apiKeys"
                        tableTitle=""
                        empty-message="No API keys to display."
                        :data="rows"
                        :total="totalApiKeys"
                        :columns="tableColumns"
                        :callback="tableCallback"
                        @handleEvent="tableEvent"
                    ></ing-table>

                    <add-api-key-modal
                        :show-modal="showAddModal"
                        @close="onCloseAddModal"
                    ></add-api-key-modal>

                    <edit-api-key-modal
                        :show-modal="showEditModal"
                        :prepopulateData="selectedApiKey"
                        @close="onCloseEditModal"
                    ></edit-api-key-modal>

                    <delete-api-key-modal
                        :show-modal="showDeleteModal"
                        :prepopulateData="selectedApiKey"
                        @close="showDeleteModal = false"
                        @confirm="onConfirmDelete"
                    ></delete-api-key-modal>

                    <feedback-modal></feedback-modal>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
    import { mapGetters, mapActions } from 'vuex';
    import IngTable from "../../common/IngTable.vue";
    import FeedbackModal from '../../common/FeedbackModal.vue';
    import { commonDateTime } from '../../common/filters';
    import Sidebar from '../Sidebar.vue';
    import AddApiKeyModal from './AddApiKeyModal.vue';
    import EditApiKeyModal from './EditApiKeyModal.vue';
    import DeleteApiKeyModal from './DeleteApiKeyModal.vue';
    import AdminApiKeyActionsDropdown from './AdminApiKeyActionsDropdown.vue';

    export default {
        name: "AdminApiKeys",
        data() {
            return {
                offset: 0,
                limit: 10,
                showAddModal: false,
                showEditModal: false,
                showDeleteModal: false,
                selectedApiKey: {},
                tableColumns: [
                    { field: 'description', name: 'Description', sortable: false, wordWrap: true },
                    { field: 'keyDisplay', name: 'Key', sortable: false },
                    { field: 'created_by', name: 'Created By', sortable: false },
                    { field: 'createdDisplay', name: 'Created', sortable: false },
                    { field: 'lastUsedDisplay', name: 'Last Used', sortable: false },
                    { field: 'actions', name: 'Actions', component: AdminApiKeyActionsDropdown, wordWrap: true }
                ]
            };
        },
        components: {
            'sidebar': Sidebar,
            'ing-table': IngTable,
            'add-api-key-modal': AddApiKeyModal,
            'edit-api-key-modal': EditApiKeyModal,
            'delete-api-key-modal': DeleteApiKeyModal,
            'feedback-modal': FeedbackModal
        },
        computed: {
            ...mapGetters([
                'apiKeys',
                'totalApiKeys'
            ]),
            rows: function() {
                return this.apiKeys.map(apiKey => ({
                    ...apiKey,
                    elem_id: apiKey.id,
                    keyDisplay: `${apiKey.key_prefix}...`,
                    createdDisplay: commonDateTime(apiKey.createdAt),
                    lastUsedDisplay: apiKey.last_used_at ? commonDateTime(apiKey.last_used_at) : 'Never'
                }));
            }
        },
        methods: {
            ...mapActions([
                'fetchApiKeys',
                'deleteApiKey',
                'displayFeedback'
            ]),
            loadApiKeys: async function() {
                try {
                    await this.fetchApiKeys({ limit: this.limit, offset: this.offset });
                } catch (error) {
                    this.displayFeedback({ type: 'error', errorObj: error });
                }
            },
            onAddApiKey: function() {
                this.showAddModal = true;
            },
            onCloseAddModal: function(action) {
                this.showAddModal = false;
                if (action === 'submit') {
                    this.loadApiKeys();
                }
            },
            onCloseEditModal: function(action) {
                this.showEditModal = false;
                if (action === 'submit') {
                    this.loadApiKeys();
                }
            },
            tableEvent: function(event) {
                this.selectedApiKey = { id: event.data.id, description: event.data.description };
                if (event.action === 'editApiKey') {
                    this.showEditModal = true;
                } else if (event.action === 'deleteApiKey') {
                    this.showDeleteModal = true;
                }
            },
            onConfirmDelete: async function(event) {
                this.showDeleteModal = false;
                try {
                    await this.deleteApiKey(event.id);
                } catch (error) {
                    this.displayFeedback({ type: 'error', errorObj: error });
                }
                await this.loadApiKeys();
            },
            tableCallback: function({limit, offset}) {
                this.limit = limit;
                this.offset = offset;
                this.loadApiKeys();
            }
        }
    };
</script>

<style scoped>
    .right-toolbar{
        float:right;
        padding-bottom:5px;
    }
</style>
