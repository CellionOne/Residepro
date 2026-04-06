import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListNotices, useCreateNotice, useUpdateNotice, useDeleteNotice, getListNoticesQueryKey, type Notice } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { BellRing, Plus, Trash2, Pencil } from "lucide-react";

function statusVariant(s: string) {
  if (s === "published") return "default";
  if (s === "draft") return "outline";
  return "secondary";
}

type NoticeFormState = { title: string; content: string; targetRole: string; status: string; publishedAt: string };
const EMPTY: NoticeFormState = { title: "", content: "", targetRole: "all", status: "draft", publishedAt: "" };

export default function Notices() {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<NoticeFormState>({ ...EMPTY });

  const qc = useQueryClient();
  const { data: notices, isLoading } = useListNotices();
  const createNotice = useCreateNotice();
  const updateNotice = useUpdateNotice();
  const deleteNotice = useDeleteNotice();

  const openCreate = () => { setEditingId(null); setForm({ ...EMPTY }); setOpen(true); };
  const openEdit = (n: Notice) => {
    setEditingId(n.id);
    setForm({ title: n.title, content: n.content, targetRole: n.targetRole ?? "all", status: n.status, publishedAt: n.publishedAt ?? "" });
    setOpen(true);
  };

  const handleSave = async () => {
    if (editingId) {
      await updateNotice.mutateAsync({ id: editingId, data: form });
    } else {
      await createNotice.mutateAsync({ data: form });
    }
    qc.invalidateQueries({ queryKey: getListNoticesQueryKey() });
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    await deleteNotice.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListNoticesQueryKey() });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><BellRing className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Notices</h1></div>
          <Button onClick={openCreate} data-testid="add-notice"><Plus className="w-4 h-4 mr-2" />New Notice</Button>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Title</TableHead><TableHead>Target Role</TableHead><TableHead>Status</TableHead><TableHead>Published</TableHead><TableHead>Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {notices?.map((n) => (
                <TableRow key={n.id} data-testid={`notice-row-${n.id}`}>
                  <TableCell className="font-medium">{n.title}</TableCell>
                  <TableCell>{n.targetRole || "all"}</TableCell>
                  <TableCell><Badge variant={statusVariant(n.status)}>{n.status}</Badge></TableCell>
                  <TableCell>{n.publishedAt ? new Date(n.publishedAt).toLocaleDateString() : "-"}</TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(n)} data-testid={`edit-notice-${n.id}`}><Pencil className="w-3 h-3" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(n.id)} data-testid={`delete-notice-${n.id}`}><Trash2 className="w-3 h-3" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingId ? "Edit Notice" : "New Notice"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="input-title" /></div>
            <div><Label>Content</Label><Textarea rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Target Role</Label>
                <Select value={form.targetRole} onValueChange={(v) => setForm({ ...form, targetRole: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="investor">Investor</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Published Date</Label><Input type="datetime-local" value={form.publishedAt?.substring(0, 16) || ""} onChange={(e) => setForm({ ...form, publishedAt: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createNotice.isPending || updateNotice.isPending} data-testid="save-notice">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
