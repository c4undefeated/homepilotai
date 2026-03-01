import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/layout/AdminLayout";
import { Navigate, useNavigate } from "react-router-dom";
import { Search, Mail, Phone, Globe, ExternalLink, MessageSquare, Building, LayoutGrid } from "lucide-react";

interface Inquiry {
  id: string;
  user_id: string;
  property_name: string;
  property_address: string | null;
  inquiry_type: string;
  message_content: string | null;
  tour_type: string | null;
  tour_date: string | null;
  tour_time: string | null;
  created_at: string;
  contact_status: string;
  contact_email_used: string | null;
  status: string;
  admin_notes: string | null;
}

const statusColors: Record<string, string> = {
  no_contact: "bg-destructive/10 text-destructive",
  contact_found: "bg-accent/10 text-accent",
  ready_to_send: "bg-primary/10 text-primary",
};

const AdminInquiries = () => {
  const { user } = useAuth();
  const { isStaff, isAdmin, loading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [contactFilter, setContactFilter] = useState("all");
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [findContactDialog, setFindContactDialog] = useState<Inquiry | null>(null);
  const [contactForm, setContactForm] = useState({ email: "", phone: "", website: "", form_url: "" });
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    if (!user || roleLoading || !isStaff) return;
    fetchInquiries();
  }, [user, roleLoading, isStaff]);

  const fetchInquiries = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const data = await invokeEdgeFunction("admin-operations", { action: "list_inquiries" });
      if (data?.inquiries) setInquiries(data.inquiries);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const saveContact = async () => {
    if (!findContactDialog) return;
    const { error } = await supabase.from("property_contacts" as any).insert({
      property_name: findContactDialog.property_name,
      property_address: findContactDialog.property_address,
      contact_email: contactForm.email || null,
      contact_phone: contactForm.phone || null,
      property_website: contactForm.website || null,
      contact_form_url: contactForm.form_url || null,
      verified: true,
      source: "manual",
    } as any);

    if (!error) {
      // Update inquiry contact status
      await invokeEdgeFunction("admin-operations", { action: "update_inquiry", inquiry_id: findContactDialog.id, contact_status: "contact_found" });
      toast({ title: "Contact saved!", description: "Future users can now contact this property directly." });
      setFindContactDialog(null);
      setContactForm({ email: "", phone: "", website: "", form_url: "" });
      fetchInquiries();
    }
  };

  const saveAdminNotes = async () => {
    if (!selectedInquiry) return;
    await invokeEdgeFunction("admin-operations", { action: "update_inquiry", inquiry_id: selectedInquiry.id, admin_notes: adminNotes });
    toast({ title: "Notes saved" });
    setSelectedInquiry(null);
    fetchInquiries();
  };

  if (roleLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isStaff) return <Navigate to="/dashboard" replace />;

  const filtered = inquiries.filter(i => {
    if (search && !i.property_name.toLowerCase().includes(search.toLowerCase()) && !i.property_address?.toLowerCase().includes(search.toLowerCase())) return false;
    if (typeFilter !== "all" && i.inquiry_type !== typeFilter) return false;
    if (contactFilter !== "all" && i.contact_status !== contactFilter) return false;
    return true;
  });

  return (
    <AdminLayout title="Inquiries" subtitle="User property contact requests">
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search property..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="availability">Availability</SelectItem>
            <SelectItem value="tour">Tour</SelectItem>
            <SelectItem value="question">Question</SelectItem>
          </SelectContent>
        </Select>
        <Select value={contactFilter} onValueChange={setContactFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Contact Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="no_contact">No Contact</SelectItem>
            <SelectItem value="contact_found">Contact Found</SelectItem>
            <SelectItem value="ready_to_send">Ready to Send</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading inquiries...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <MessageSquare size={48} className="mx-auto mb-4 opacity-30" />
          <p>No inquiries found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(inq => (
            <Card key={inq.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-semibold text-foreground">{inq.property_name}</h3>
                    <Badge variant="secondary" className="text-xs capitalize">{inq.inquiry_type}</Badge>
                    <Badge className={`text-xs ${statusColors[inq.contact_status] || "bg-muted text-muted-foreground"}`}>
                      {inq.contact_status.replace("_", " ")}
                    </Badge>
                  </div>
                  {inq.property_address && <p className="text-sm text-muted-foreground mt-0.5">{inq.property_address}</p>}
                  {inq.message_content && <p className="text-xs text-muted-foreground mt-1 truncate">{inq.message_content}</p>}
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(inq.created_at).toLocaleDateString()} · {inq.contact_email_used || "No email"}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0 flex-wrap">
                  {isAdmin && (
                    <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); navigate("/admin/listings"); }} title="Open in Listings Console">
                      <Building size={14} />
                    </Button>
                  )}
                  {inq.contact_status === "no_contact" && (
                    <Button size="sm" variant="outline" onClick={() => { setFindContactDialog(inq); setContactForm({ email: "", phone: "", website: "", form_url: "" }); }}>
                      Find Contact
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => { setSelectedInquiry(inq); setAdminNotes(inq.admin_notes || ""); }}>
                    View
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Inquiry Detail Dialog */}
      <Dialog open={!!selectedInquiry} onOpenChange={() => setSelectedInquiry(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Inquiry Details</DialogTitle></DialogHeader>
          {selectedInquiry && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-muted-foreground">Property:</span> {selectedInquiry.property_name}</div>
                <div><span className="text-muted-foreground">Type:</span> {selectedInquiry.inquiry_type}</div>
                <div><span className="text-muted-foreground">Status:</span> {selectedInquiry.contact_status}</div>
                <div><span className="text-muted-foreground">Date:</span> {new Date(selectedInquiry.created_at).toLocaleDateString()}</div>
                {selectedInquiry.tour_date && <div><span className="text-muted-foreground">Tour Date:</span> {selectedInquiry.tour_date}</div>}
                {selectedInquiry.tour_time && <div><span className="text-muted-foreground">Tour Time:</span> {selectedInquiry.tour_time}</div>}
                {selectedInquiry.contact_email_used && <div className="col-span-2"><span className="text-muted-foreground">Email Used:</span> {selectedInquiry.contact_email_used}</div>}
              </div>
              {selectedInquiry.message_content && (
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Message</p>
                  <p className="text-sm text-muted-foreground bg-muted rounded p-2">{selectedInquiry.message_content}</p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Admin Notes</p>
                <Textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} placeholder="Add internal notes..." />
              </div>
              <Button onClick={saveAdminNotes} className="w-full">Save Notes</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Find Contact Dialog */}
      <Dialog open={!!findContactDialog} onOpenChange={() => setFindContactDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Property Contact</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground mb-2">
            Add contact info for <strong>{findContactDialog?.property_name}</strong>
          </p>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Mail size={16} className="text-muted-foreground shrink-0" />
              <Input placeholder="Contact email" value={contactForm.email} onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <Phone size={16} className="text-muted-foreground shrink-0" />
              <Input placeholder="Phone number" value={contactForm.phone} onChange={e => setContactForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <Globe size={16} className="text-muted-foreground shrink-0" />
              <Input placeholder="Website URL" value={contactForm.website} onChange={e => setContactForm(f => ({ ...f, website: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <ExternalLink size={16} className="text-muted-foreground shrink-0" />
              <Input placeholder="Contact form URL" value={contactForm.form_url} onChange={e => setContactForm(f => ({ ...f, form_url: e.target.value }))} />
            </div>
            <Button onClick={saveContact} disabled={!contactForm.email && !contactForm.phone && !contactForm.website} className="w-full bg-gradient-primary text-primary-foreground">
              Save Contact
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminInquiries;
