import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/useStore';
import { Plug, ShieldAlert } from 'lucide-react';

const integrationItems = [
  {
    name: 'Fulfillment (Truepill / FuzeRx)',
    description: 'Patient creation, prescription submission, and pharmacy order fulfillment.',
    status: 'Not configured',
  },
  {
    name: 'Clinical Decision Support (FDB)',
    description: 'Drug interaction checks, allergy alerts, and licensed dosing guidance.',
    status: 'Not configured',
  },
  {
    name: 'E-Prescribing (Surescripts / EHR)',
    description: 'Direct NewRx and renewal workflows with licensed prescribers.',
    status: 'Not configured',
  },
  {
    name: 'SMS & Voice Gateway (Twilio)',
    description: 'External SMS/voice reminder delivery outside the browser.',
    status: 'Not configured',
  },
];

const Integrations = () => {
  const { elderlyMode } = useStore();

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className={cn('text-2xl font-bold flex items-center gap-2', elderlyMode && 'text-3xl')}>
            <Plug size={elderlyMode ? 32 : 26} className="text-primary" />
            Integrations
          </h1>
          <p className="text-muted-foreground mt-1">
            External healthcare vendor integrations require server-side credentials (for example via Supabase Edge Functions).
          </p>
        </div>

        <Card className="border-warning/30 bg-warning/10">
          <CardContent className="p-4 flex items-start gap-3">
            <ShieldAlert className="text-warning shrink-0 mt-0.5" size={20} />
            <p className="text-sm text-muted-foreground">
              No private vendor API keys are stored in the browser. None of the external provider integrations below are active in this demo deployment.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrationItems.map((item) => (
            <Card key={item.name} className="glass">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{item.name}</CardTitle>
                  <Badge variant="outline" className="shrink-0">
                    {item.status}
                  </Badge>
                </div>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Connect this provider using a server-side Supabase Edge Function with environment secrets.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default Integrations;
