import { showAlert } from '@/components/app-alert';
import { JourneyButton, JourneyLayout } from '@/components/journey';
import OptionPicker from '@/components/option-picker';
import { getErrorMessage } from '@/infra/api/api';
import { Journey } from '@/infra/journey';
import { NamedResource } from '@/infra/models';
import { JourneyNotification } from '@/infra/notifications/journey-notification';
import { CompaniesRepository } from '@/infra/repositories/companies.repository';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';

const companiesRepository = new CompaniesRepository();

export default function SelectCompany() {
  const router = useRouter();
  const [companies, setCompanies] = useState<NamedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [selected, setSelected] = useState<NamedResource | null>(null);

  useEffect(() => {
    companiesRepository.list()
      .then(setCompanies)
      .catch(error => showAlert(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(name: string) {
    const created = await companiesRepository.create(name);
    setCompanies(current => [...current, created]);
    return created;
  }

  async function handleStart() {
    if (!selected || starting) return;
    setStarting(true);
    try {
      await Journey.start({ company: selected._id }, { companyName: selected.name });
      router.replace('/tracking');
      JourneyNotification.offerOverlayOnce();
    } catch (error) {
      showAlert(getErrorMessage(error, 'Não foi possível iniciar a jornada.'));
      setStarting(false);
    }
  }

  return (
    <JourneyLayout
      subtitle="Selecione qual será a empresa contratante:"
      footer={(
        <>
          <JourneyButton variant="cancel" text="Cancelar" onPress={() => router.back()} />
          <JourneyButton variant="start" text="Iniciar" onPress={handleStart} disabled={!selected} loading={starting} />
        </>
      )}
    >
      <OptionPicker
        options={companies}
        loading={loading}
        selectedId={selected?._id}
        placeholder="Buscar ou cadastrar empresa"
        emptyText="Nenhuma empresa cadastrada. Digite o nome para cadastrar."
        onSelect={setSelected}
        onCreate={handleCreate}
      />
    </JourneyLayout>
  );
}
