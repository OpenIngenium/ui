<template>
    <ing-modal v-if="showModal" @close="close">
        <template slot="title">
            {{ createdKey ? 'API Key Created' : 'Add API Key' }}
        </template>
        <template slot="body">
            <template v-if="!createdKey">
                <div class="form-group">
                    <label for="api-key-description">
                        Description*
                    </label>
                    <input
                        id="api-key-description"
                        class="form-control"
                        maxlength="255"
                        placeholder="e.g. Claude Desktop - Jane"
                        v-model="description"
                        @keyup.enter="submit">
                </div>
                <div v-if="errorMessage" style="color: red;">
                    Error: {{ errorMessage }}
                    <copy-error-button :text="`Error: ${errorMessage}`" small></copy-error-button>
                </div>
            </template>
            <template v-else>
                <div class="alert alert-warning">
                    Copy this key now. For security it is stored only as a hash and
                    <strong>will not be shown again</strong>.
                </div>
                <div class="input-group">
                    <input
                        id="api-key-value"
                        class="form-control"
                        readonly
                        :value="createdKey"
                        @focus="$event.target.select()">
                    <span class="input-group-btn">
                        <button type="button" class="btn btn-default" @click="copy">
                            <span class="glyphicon" :class="copyStatus === 'copied' ? 'glyphicon-ok' : 'glyphicon-copy'"></span>
                            {{ copyLabel }}
                        </button>
                    </span>
                </div>
            </template>
        </template>
        <template slot="footer">
            <template v-if="!createdKey">
                <button type="button"
                        class="btn btn-default pull-left"
                        @click="close">
                    Cancel
                </button>
                <button
                    type="button"
                    class="btn btn-primary pull-right"
                    :disabled="!inputValidated || submitting"
                    @click="submit">
                    Create
                </button>
            </template>
            <button
                v-else
                type="button"
                class="btn btn-primary pull-right"
                @click="close">
                Done
            </button>
        </template>
    </ing-modal>
</template>

<script>
    import { mapActions } from "vuex";
    import IngModal from "../../common/IngModal.vue";
    import CopyErrorButton from "../../common/CopyErrorButton.vue";
    import { copyToClipboard } from "../../common/copy-to-clipboard";

    export default {
        name: "AddApiKeyModal",
        props: {
            showModal: {
                type: Boolean,
                required: true,
                default: false
            }
        },
        components: {
            'ing-modal': IngModal,
            'copy-error-button': CopyErrorButton
        },
        data() {
            return {
                description: '',
                // the secret only lives in this component and is cleared when the modal closes
                createdKey: '',
                errorMessage: '',
                submitting: false,
                copyStatus: ''
            };
        },
        computed: {
            inputValidated: function() {
                return this.description.trim().length > 0 && this.description.length <= 255;
            },
            copyLabel: function() {
                if (this.copyStatus === 'copied') {
                    return 'Copied';
                }
                return this.copyStatus === 'failed' ? 'Copy failed' : 'Copy';
            }
        },
        methods: {
            ...mapActions([
                "createApiKey",
            ]),
            resetFields: function() {
                this.description = '';
                this.createdKey = '';
                this.errorMessage = '';
                this.submitting = false;
                this.copyStatus = '';
            },
            close: function() {
                // a key that was created must refresh the list even if the dialog is dismissed with the X
                const action = this.createdKey ? 'submit' : 'cancel';
                this.resetFields();
                this.$emit('close', action);
            },
            copy: async function() {
                this.copyStatus = (await copyToClipboard(this.createdKey)) ? 'copied' : 'failed';
            },
            submit: async function() {
                if (!this.inputValidated || this.submitting) {
                    return;
                }
                this.submitting = true;
                this.errorMessage = '';
                try {
                    const created = await this.createApiKey(this.description.trim());
                    this.createdKey = created.key;
                } catch (error) {
                    this.errorMessage = error.message;
                } finally {
                    this.submitting = false;
                }
            }
        }
    };
</script>
