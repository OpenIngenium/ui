<template>
    <ing-modal v-if="showModal" @close="close">
        <template slot="title">
            Delete API Key
        </template>
        <template slot="body">
            <div>
                Are you sure you want to delete this API key? Anything that uses it will stop working.
            </div>
            <ul style="margin-top: 10px;">
                <li>Description: {{ prepopulateData.description }}</li>
            </ul>
        </template>
        <template slot="footer">
            <button type="button"
                    class="btn btn-default pull-left"
                    @click="close">
                Cancel
            </button>
            <button
                type="button"
                class="btn btn-primary pull-right"
                @click="submit">
                Delete
            </button>
        </template>
    </ing-modal>
</template>

<script>
    import IngModal from "../../common/IngModal.vue";

    export default {
        name: "DeleteApiKeyModal",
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
        },
        methods: {
            close: function() {
                this.$emit('close');
            },
            submit: function() {
                this.$emit('confirm', { id: this.prepopulateData.id });
            }
        }
    };
</script>
