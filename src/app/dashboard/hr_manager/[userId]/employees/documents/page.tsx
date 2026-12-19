'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Download } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import DocumentSummaryWidgets from './components/DocumentSummaryWidgets';
import DocumentFilters from './components/DocumentFilters';
import DocumentsTable from './components/DocumentsTable';
import UploadDocumentModal from './components/UploadDocumentModal';
import MissingDocumentsSection from './components/MissingDocumentsSection';
import ExpiryAlertsPanel from './components/ExpiryAlertsPanel';

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [department, setDepartment] = useState('');
  const [expiryStatus, setExpiryStatus] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const [documents, setDocuments] = useState<any[]>([]);
  const [missingDocuments, setMissingDocuments] = useState<any[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string; employeeId: string }>>([]);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/users', { params: { limit: 100 } });
      const usersRaw =
        res.data?.data?.users ||
        res.data?.data?.items ||
        (Array.isArray(res.data?.data) ? res.data.data : []);

      const mappedEmployees: Array<{ id: string; name: string; employeeId: string }> = [];
      const extractedDocs: any[] = [];
      const missingList: any[] = [];

      usersRaw.forEach((u: any) => {
        const uid = String(u._id || u.id);
        const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Employee';
        const empId = u.employeeId || uid.slice(-6).toUpperCase();
        const dept = u.department || 'General';
        mappedEmployees.push({ id: uid, name, employeeId: empId });

        const userDocs = Array.isArray(u.documents) ? u.documents : [];
        if (userDocs.length === 0) {
          missingList.push({
            id: uid,
            employeeName: name,
            employeeId: empId,
            department: dept,
            missingDocuments: ['ID Proof', 'Address Proof'],
          });
        } else {
          userDocs.forEach((doc: any, idx: number) => {
            const expDate = doc.expiryDate ? new Date(doc.expiryDate) : null;
            const isExpired = expDate ? expDate < new Date() : false;
            const status: 'verified' | 'not-verified' | 'expired' = isExpired
              ? 'expired'
              : doc.verified
              ? 'verified'
              : 'not-verified';
            extractedDocs.push({
              id: String(doc._id || `${uid}-${idx}`),
              userId: uid,
              employeeName: name,
              employeeId: empId,
              department: dept,
              documentType: doc.type || doc.category || 'Document',
              documentTitle: doc.name || doc.title || doc.fileName || 'Document',
              uploadedOn: doc.uploadedAt
                ? new Date(doc.uploadedAt).toISOString().split('T')[0]
                : '',
              expiryDate: expDate ? expDate.toISOString().split('T')[0] : undefined,
              status,
              documentUrl: doc.url || doc.fileUrl || '#',
            });
          });
        }
      });

      setEmployees(mappedEmployees);
      setDocuments(extractedDocs);
      setMissingDocuments(missingList);
    } catch (err) {
      console.error('Error loading employee documents:', err);
      setEmployees([]);
      setDocuments([]);
      setMissingDocuments([]);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const expiringDocuments = useMemo(() => {
    const now = Date.now();
    return documents
      .filter((d) => {
        if (!d.expiryDate) return false;
        const diffDays = Math.ceil((new Date(d.expiryDate).getTime() - now) / 86400000);
        return diffDays >= 0 && diffDays <= 30;
      })
      .map((d) => ({
        id: d.id,
        employeeName: d.employeeName,
        employeeId: d.employeeId,
        documentTitle: d.documentTitle,
        documentType: d.documentType,
        expiryDate: d.expiryDate,
        daysUntilExpiry: Math.max(0, Math.ceil((new Date(d.expiryDate).getTime() - now) / 86400000)),
      }));
  }, [documents]);

  const expiredDocuments = useMemo(() => {
    const now = Date.now();
    return documents
      .filter((d) => d.status === 'expired' && d.expiryDate)
      .map((d) => ({
        id: d.id,
        employeeName: d.employeeName,
        employeeId: d.employeeId,
        documentTitle: d.documentTitle,
        documentType: d.documentType,
        expiryDate: d.expiryDate,
        daysExpired: Math.max(1, Math.ceil((now - new Date(d.expiryDate).getTime()) / 86400000)),
      }));
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return documents.filter((d) => {
      if (
        q &&
        !d.employeeName.toLowerCase().includes(q) &&
        !d.documentTitle.toLowerCase().includes(q) &&
        !d.employeeId.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (documentType && d.documentType.toLowerCase() !== documentType.toLowerCase()) return false;
      if (department && d.department.toLowerCase() !== department.toLowerCase()) return false;
      if (expiryStatus && d.status !== expiryStatus) return false;
      return true;
    });
  }, [documents, searchTerm, documentType, department, expiryStatus]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setDocumentType('');
    setDepartment('');
    setExpiryStatus('');
    setDateRange('');
  };

  const handleView = (id: string) => {
    const doc = documents.find((d) => d.id === id);
    if (doc?.documentUrl && doc.documentUrl !== '#') {
      window.open(doc.documentUrl, '_blank');
    }
  };

  const handleDelete = async (id: string) => {
    const doc = documents.find((d) => d.id === id);
    if (!doc || !confirm('Are you sure you want to delete this document?')) return;
    try {
      await axiosInstance.delete(`/users/${doc.userId}/documents`, { data: { documentId: id } });
      await fetchDocuments();
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const handleUploadSubmit = async (data: any) => {
    try {
      if (data.employeeId && data.file) {
        const formData = new FormData();
        formData.append('file', data.file);
        if (data.documentType) formData.append('type', data.documentType);
        if (data.documentTitle) formData.append('name', data.documentTitle);
        await axiosInstance.post(`/users/${data.employeeId}/documents`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        await fetchDocuments();
      }
    } catch (err) {
      console.error('Failed to upload document:', err);
    } finally {
      setIsUploadModalOpen(false);
    }
  };

  const handleExportList = () => {
    const headers = ['Employee', 'Employee ID', 'Department', 'Document Type', 'Title', 'Uploaded On', 'Status'];
    const csv = [
      headers.join(','),
      ...filteredDocuments.map((d) =>
        [d.employeeName, d.employeeId, d.department, d.documentType, d.documentTitle, d.uploadedOn, d.status]
          .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employee-documents.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Employee Documents</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage and track all employee documents</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportList}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export List
          </button>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Upload Document
          </button>
        </div>
      </div>

      <DocumentSummaryWidgets
        total={documents.length}
        missing={missingDocuments.length}
        expiringSoon={expiringDocuments.length}
        expired={expiredDocuments.length}
        verified={documents.filter((d) => d.status === 'verified').length}
        notVerified={documents.filter((d) => d.status === 'not-verified').length}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <DocumentFilters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              documentType={documentType}
              onDocumentTypeChange={setDocumentType}
              department={department}
              onDepartmentChange={setDepartment}
              expiryStatus={expiryStatus}
              onExpiryStatusChange={setExpiryStatus}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              onClearFilters={handleClearFilters}
            />
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <DocumentsTable
              documents={filteredDocuments}
              onView={handleView}
              onDownload={handleView}
              onReplace={() => setIsUploadModalOpen(true)}
              onVerify={() => {}}
              onUnverify={() => {}}
              onDelete={handleDelete}
            />
          </div>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <ExpiryAlertsPanel
            expiringDocuments={expiringDocuments}
            expiredDocuments={expiredDocuments}
          />

          <MissingDocumentsSection
            missingDocuments={missingDocuments}
            onSendReminder={() => {}}
            onAddDocument={() => setIsUploadModalOpen(true)}
          />
        </div>
      </div>

      <UploadDocumentModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSubmit={handleUploadSubmit}
        employees={employees}
      />
    </div>
  );
}
