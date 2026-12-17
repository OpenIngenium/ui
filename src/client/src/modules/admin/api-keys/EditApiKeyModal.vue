<template>
    <ing-modal v-if="showModal" @close="cancel">
        <template slot="title">
            Edit API Key Description
        </template>
        <template slot="body">
            <div class="form-group">
                <label for="api-key-edit-description">
                    Description*
                </label>
                <input
                    id="api-key-edit-description"
                    class="form-control"
                    maxlength="255"
                    v-model="description"
                    @keyup.enter="submit">
            </div>
            <div v-if="errorMessage" style="color: red;">
                Error: {{ errorMessage }}
                <copy-error-button :text="`Error: ${errorMessage}`" small></copy-error-button>
            </div>
        </template>
        <template slot="footer">
            <button type="button"
                    class="btn btn-default pull-left"
                    @click="cancel">
                Cancel
            </button>
            <button
                type="button"
                class="btn btn-primary pull-right"
                :disabled="!inputValidated || submitting"
                @click="submit">
                Save
            </button>
        </template>
    </ing-modal>
</template>

<script>
    import { mapActions } from "vuex";
    import IngModal from "../../common/IngModal.vue";
    import CopyErrorButton from "../../common/CopyErrorButton.vue";

    export default {
        name: "EditApiKeyModal",
        props: {
            showModal: {
                type: Boolean,
                required: true,
                default: false
            },
            prepopulateData: {
                type: Object,
                default: () => ({})
            }
        },
        components: {
            'ing-modal': IngModal,
            'copy-error-button': CopyErrorButton
        },
        data() {
            return {
                description: this.prepopulateData.description || '',
                errorMessage: '',
                submitting: false
            };
        },
        computed: {
            inputValidated: function() {
                return this.description.trim().length > 0 && this.description.length <= 255;
            }
        },
        methods: {
            ...mapActions([
                "editApiKey",
            ]),
            cancel: function() {
                this.errorMessage = '';
                this.$emit('close', 'cancel');
            },
            submit: async function() {
                if (!this.inputValidated || this.submitting) {
                    return;
                }
                this.submitting = true;
                this.errorMessage = '';
                try {
                    await this.editApiKey({
                        apiKeyId: this.prepopulateData.id,
                        description: this.description.trim()
                    });
                    this.$emit('close', 'submit');
                } catch (error) {
                    this.errorMessage = error.message;
                } finally {
                    this.submitting = false;
                }
            }
        },
        watch: {
            prepopulateData: function(newVal) {
                this.description = newVal.description || '';
                this.errorMessage = '';
            }
        }
    };
</script>
