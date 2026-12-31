<template>
  <AlertDialogRoot :open="confirmState.open" @update:open="(open) => open || answerConfirm(false)">
    <AlertDialogPortal>
      <AlertDialogOverlay class="v-modal-bg confirm-bg">
        <AlertDialogContent
          class="v-modal confirm-modal"
          v-bind="confirmState.text ? {} : { 'aria-describedby': undefined }"
        >
          <div class="v-modal-body">
            <AlertDialogTitle class="confirm-title">{{ confirmState.title }}</AlertDialogTitle>
            <AlertDialogDescription v-if="confirmState.text" class="confirm-text">
              {{ confirmState.text }}
            </AlertDialogDescription>
          </div>
          <div class="v-modal-foot confirm-foot">
            <AlertDialogCancel class="btn-ghost">Cancel</AlertDialogCancel>
            <!-- not AlertDialogAction: that closes first, which would count as "no" -->
            <button type="button" class="btn-danger" @click="answerConfirm(true)">
              {{ confirmState.action }}
            </button>
          </div>
        </AlertDialogContent>
      </AlertDialogOverlay>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>

<script setup>
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from 'reka-ui'
import { answerConfirm, confirmState } from '../lib/confirm'
</script>
