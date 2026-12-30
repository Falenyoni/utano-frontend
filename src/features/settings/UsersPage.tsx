import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getUsers,
  getRoles,
  createUser,
  assignUserRoles,
  deactivateUser,
  activateUser,
  resetUserPassword,
  type UserRow,
  type RoleRow,
} from './rbacApi'
import { UserImportModal } from './UserImportModal'
import { useAuth } from '@/shared/lib/auth/AuthContext'

const emptyCreate = { firstName: '', lastName: '', email: '', password: '', role: 'Receptionist' }

export function UsersPage() {
  const qc = useQueryClient()
  const { hasPermission } = useAuth()
  const { data: users = [], isLoading } = useQuery({ queryKey: ['users'], queryFn: getUsers })
  const { data: roles = [] } = useQuery({ queryKey: ['roles'], queryFn: getRoles })

  const [showCreate, setShowCreate] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [assignUser, setAssignUser] = useState<UserRow | null>(null)
  const [assignedRoleIds, setAssignedRoleIds] = useState<string[]>([])
  const [createForm, setCreateForm] = useState(emptyCreate)
  const [createError, setCreateError] = useState('')
  const [resetPwUser, setResetPwUser] = useState<UserRow | null>(null)

  const createMutation = useMutation({
    mutationFn: () => createUser(createForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      setShowCreate(false)
      setCreateForm(emptyCreate)
      setCreateError('')
    },
    onError: (e: Error) => setCreateError(e.message),
  })

  const assignMutation = useMutation({
    mutationFn: () => assignUserRoles(assignUser!.id, assignedRoleIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      setAssignUser(null)
    },
  })

  const toggleMutation = useMutation({
    mutationFn: (u: UserRow) =>
      u.status === 'Active' ? deactivateUser(u.id) : activateUser(u.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })

  function openAssign(u: UserRow) {
    setAssignUser(u)
    const fromAssignments = u.roleIds ?? []
    const primaryRoleId = roles.find((r) => r.name === u.role)?.id
    const initialIds =
      primaryRoleId && !fromAssignments.includes(primaryRoleId)
        ? [...fromAssignments, primaryRoleId]
        : fromAssignments
    setAssignedRoleIds(initialIds)
  }

  const activeRoles = roles.filter((r) => r.isActive)

  return (
    <div className="space-y-6">
      {showImport && (
        <UserImportModal
          onClose={() => setShowImport(false)}
          onDone={() => setShowImport(false)}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Users</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Manage staff accounts and their role assignments
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasPermission('settings.users.manage') && (
            <button
              onClick={() => setShowImport(true)}
              className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              ↑ Import
            </button>
          )}
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2 utano-primary utano-primary-hover text-white text-sm font-medium rounded-lg"
          >
            Add User
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <div className="utano-table-frame bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-x-auto">
          <table aria-label="Practice users" className="utano-record-table w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 text-left">
                <th scope="col" className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Name</th>
                <th scope="col" className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Email</th>
                <th scope="col" className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Role</th>
                <th scope="col" className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th scope="col" className="px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                    {u.fullName}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        u.status === 'Active'
                          ? 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openAssign(u)}
                        className="text-blue-600 dark:text-blue-400 hover:underline text-xs"
                      >
                        Assign Roles
                      </button>
                      {hasPermission('settings.users.manage') && (
                        <button
                          onClick={() => setResetPwUser(u)}
                          className="text-amber-600 dark:text-amber-400 hover:underline text-xs"
                        >
                          Reset Password
                        </button>
                      )}
                      <button
                        onClick={() => toggleMutation.mutate(u)}
                        className="text-gray-500 hover:underline text-xs"
                      >
                        {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create user modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-lg">Add User</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  First Name *
                </label>
                <input
                  value={createForm.firstName}
                  onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })}
                  className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Last Name *
                </label>
                <input
                  value={createForm.lastName}
                  onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })}
                  className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email *
              </label>
              <input
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Temporary Password *
              </label>
              <input
                type="password"
                value={createForm.password}
                onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Role *
              </label>
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
              >
                <option value="Admin">Admin</option>
                <option value="Doctor">Doctor</option>
                <option value="Nurse">Nurse</option>
                <option value="Receptionist">Receptionist</option>
                <option value="Billing">Billing</option>
              </select>
            </div>
            {createError && <p className="text-sm text-red-600">{createError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => { setShowCreate(false); setCreateForm(emptyCreate); setCreateError('') }}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                disabled={
                  !createForm.firstName || !createForm.lastName || !createForm.email ||
                  !createForm.password || createMutation.isPending
                }
                onClick={() => createMutation.mutate()}
                className="px-4 py-2 utano-primary utano-primary-hover disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {createMutation.isPending ? 'Creating…' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset password modal */}
      {resetPwUser && (
        <ResetPasswordModal
          user={resetPwUser}
          onClose={() => setResetPwUser(null)}
        />
      )}

      {/* Assign roles modal */}
      {assignUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-lg">
              Assign Roles — {assignUser.fullName}
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Select roles to assign. This replaces any existing role assignments.
            </p>
            <div className="space-y-2">
              {activeRoles.map((r: RoleRow) => (
                <label key={r.id} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignedRoleIds.includes(r.id)}
                    onChange={(e) =>
                      setAssignedRoleIds(
                        e.target.checked
                          ? [...assignedRoleIds, r.id]
                          : assignedRoleIds.filter((id) => id !== r.id),
                      )
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-[var(--color-primary)]"
                  />
                  <span className="text-gray-800 dark:text-gray-200">{r.name}</span>
                  {r.description && (
                    <span className="text-gray-400 dark:text-gray-500 text-xs">— {r.description}</span>
                  )}
                </label>
              ))}
            </div>
            {assignMutation.error && (
              <p className="text-sm text-red-600">{(assignMutation.error as Error).message}</p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setAssignUser(null)}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                disabled={assignedRoleIds.length === 0 || assignMutation.isPending}
                onClick={() => assignMutation.mutate()}
                className="px-4 py-2 utano-primary utano-primary-hover disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {assignMutation.isPending ? 'Saving…' : 'Assign Roles'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ResetPasswordModal({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const mutation = useMutation({
    mutationFn: () => resetUserPassword(user.id, form.newPassword),
    onSuccess: () => setSuccess(true),
    onError: (e: Error) => setError(e.message),
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (form.newPassword !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    mutation.mutate()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-lg">
          Reset Password — {user.fullName}
        </h4>

        {success ? (
          <div className="space-y-4">
            <p className="text-sm text-green-600 dark:text-green-400">
              Password has been reset successfully.
            </p>
            <div className="flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 utano-primary utano-primary-hover text-white text-sm font-medium rounded-lg"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                required
                className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
              />
              <p className="text-xs text-gray-400 mt-1">Min 8 chars, uppercase, lowercase, number.</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                required
                className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
              />
            </div>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={mutation.isPending || !form.newPassword || !form.confirmPassword}
                className="px-4 py-2 utano-primary utano-primary-hover disabled:opacity-50 text-white text-sm font-medium rounded-lg"
              >
                {mutation.isPending ? 'Resetting…' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
