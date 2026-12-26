"use client"

import { useCallback, useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export type DeleteConfirmRequest = {
  title: string
  description: string
  onConfirm: () => void | Promise<unknown>
}

export function DeleteConfirmDialog({
  request,
  onOpenChange,
  pending = false,
}: {
  request: DeleteConfirmRequest | null
  onOpenChange: (open: boolean) => void
  pending?: boolean
}) {
  async function handleConfirm() {
    if (!request) return
    await request.onConfirm()
    onOpenChange(false)
  }

  return (
    <AlertDialog open={request !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{request?.title ?? "Delete this item?"}</AlertDialogTitle>
          <AlertDialogDescription>{request?.description ?? ""}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              event.preventDefault()
              void handleConfirm()
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function useDeleteConfirm(pending = false) {
  const [request, setRequest] = useState<DeleteConfirmRequest | null>(null)

  const confirmDelete = useCallback((options: DeleteConfirmRequest) => {
    setRequest(options)
  }, [])

  const dismiss = useCallback(() => {
    setRequest(null)
  }, [])

  return {
    confirmDelete,
    deleteConfirmDialog: (
      <DeleteConfirmDialog
        request={request}
        pending={pending}
        onOpenChange={(open) => {
          if (!open) dismiss()
        }}
      />
    ),
  }
}