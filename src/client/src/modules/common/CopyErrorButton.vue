<template>
    <button
        type="button"
        class="btn btn-default copy-error-button"
        :class="{'btn-xs': small}"
        :disabled="!text"
        title="Copy the full error to the clipboard"
        @click="copy">
        <span class="glyphicon" :class="iconClass"></span>
        {{ label }}
    </button>
</template>

<script>
    import { copyToClipboard } from "./copy-to-clipboard";

    export default {
        name: "CopyErrorButton",
        props: {
            text: {
                type: String,
                default: ""
            },
            small: {
                type: Boolean,
                default: false
            }
        },
        data() {
            return {
                status: "",
                timer: null
            };
        },
        computed: {
            iconClass: function() {
                if (this.status === "copied") {
                    return "glyphicon-ok";
                }
                return this.status === "failed" ? "glyphicon-remove" : "glyphicon-copy";
            },
            label: function() {
                if (this.status === "copied") {
                    return "Copied";
                }
                return this.status === "failed" ? "Copy failed" : "Copy to clipboard";
            }
        },
        methods: {
            copy: function() {
                return copyToClipboard(this.text).then((ok) => {
                    this.status = ok ? "copied" : "failed";
                    clearTimeout(this.timer);
                    this.timer = setTimeout(() => { this.status = ""; }, 2000);
                });
            }
        },
        beforeDestroy() {
            clearTimeout(this.timer);
        }
    };
</script>
