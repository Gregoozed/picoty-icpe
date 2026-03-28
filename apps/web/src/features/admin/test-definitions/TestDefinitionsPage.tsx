import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { TestDefinitionsList } from './TestDefinitionsList';
import { BulkAssignmentsTab } from './BulkAssignmentsTab';

export function TestDefinitionsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Paramètres Tests</h1>

      <Tabs defaultValue="definitions">
        <TabsList>
          <TabsTrigger value="definitions">Définitions</TabsTrigger>
          <TabsTrigger value="generate">Affectation des tests</TabsTrigger>
        </TabsList>

        <TabsContent value="definitions">
          <TestDefinitionsList />
        </TabsContent>

        <TabsContent value="generate">
          <BulkAssignmentsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
