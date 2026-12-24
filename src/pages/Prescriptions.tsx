import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PrescriptionsEmptyState } from '@/components/prescriptions/PrescriptionsEmptyState';
import { MedicalDisclaimer } from '@/components/MedicalDisclaimer';
import { cn } from '@/lib/utils';
import {
  FileText,
  Upload,
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const statusConfig = {
  pending: { label: 'Processing', icon: Clock, color: 'bg-warning/20 text-warning' },
  processed: { label: 'Processed', icon: CheckCircle, color: 'bg-success/20 text-success' },
  error: { label: 'Error', icon: AlertCircle, color: 'bg-destructive/20 text-destructive' },
};

export const Prescriptions = () => {
  const { prescriptions, deletePrescription, elderlyMode } = useStore();

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this prescription and its stored file?')) return;
    try {
      await deletePrescription(id);
      toast.success('Prescription deleted');
    } catch {
      // Error toast is shown by store
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className={cn('text-2xl font-bold flex items-center gap-2', elderlyMode && 'text-3xl')}>
              <FileText size={elderlyMode ? 32 : 26} className="text-primary" />
              Prescriptions
            </h1>
            <p className={cn('text-muted-foreground', elderlyMode && 'text-lg')}>
              Upload and manage your prescription documents (stored privately)
            </p>
          </div>
          <Link to="/prescriptions/upload">
            <Button
              className={cn('gradient-primary gap-2 shadow-glow', elderlyMode && 'h-14 text-lg px-6')}
            >
              <Upload size={elderlyMode ? 24 : 20} />
              Upload & Scan Prescription
            </Button>
          </Link>
        </div>

        <MedicalDisclaimer compact highlightOcr />

        {prescriptions.length === 0 ? (
          <PrescriptionsEmptyState />
        ) : (
          <div className="space-y-4">
            {prescriptions.map((prescription) => {
              const status = statusConfig[prescription.status];
              const StatusIcon = status.icon;

              return (
                <Card
                  key={prescription.id}
                  className="shadow-soft hover:shadow-lg transition-all"
                >
                  <CardContent className={cn('p-4', elderlyMode && 'p-6')}>
                    <div className="flex flex-wrap items-center gap-4">
                      {prescription.signedUrl &&
                      prescription.fileMimeType?.startsWith('image/') ? (
                        <img
                          src={prescription.signedUrl}
                          alt={prescription.fileName}
                          className="w-14 h-14 object-cover rounded-lg border border-border shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                          <FileText className="text-primary" size={24} />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className={cn('font-semibold truncate', elderlyMode && 'text-lg')}>
                            {prescription.fileName}
                          </h3>
                          <Badge className={cn(status.color, 'gap-1')}>
                            <StatusIcon size={12} />
                            {status.label}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Calendar size={14} />
                          <span className={cn(elderlyMode && 'text-base')}>
                            Uploaded {format(new Date(prescription.uploadedAt), 'MMM d, yyyy')}
                          </span>
                        </div>
                        {prescription.parsedMedicines.length > 0 && (
                          <p className={cn('text-sm text-muted-foreground mt-1', elderlyMode && 'text-base')}>
                            {prescription.parsedMedicines.length} medicine
                            {prescription.parsedMedicines.length !== 1 ? 's' : ''} saved
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {prescription.signedUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              window.open(prescription.signedUrl, '_blank', 'noopener,noreferrer')
                            }
                            className="gap-1"
                          >
                            <ExternalLink size={14} />
                            View File
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleDelete(prescription.id)}
                          className="text-muted-foreground hover:text-destructive"
                          title="Delete prescription"
                        >
                          <Trash2 size={18} />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Prescriptions;
