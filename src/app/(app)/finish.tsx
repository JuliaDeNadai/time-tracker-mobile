import { showAlert } from '@/components/app-alert';
import { JourneyButton, JourneyLayout, journeyText } from '@/components/journey';
import OptionPicker from '@/components/option-picker';
import UnderlineInput from '@/components/underline-input';
import { useAuth } from '@/context/auth-context.context';
import { getErrorMessage } from '@/infra/api/api';
import { Journey, journeySummary } from '@/infra/journey';
import { NamedResource } from '@/infra/models';
import { ServicesRepository } from '@/infra/repositories/services.repository';
import { ActiveEntry, ActiveEntryStorage } from '@/infra/storage/active-entry';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text } from 'react-native';

const servicesRepository = new ServicesRepository();

export default function FinishEntry() {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const [entry, setEntry] = useState<ActiveEntry | null>(null);
  const [services, setServices] = useState<NamedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<NamedResource[]>([]);
  const [details, setDetails] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ActiveEntryStorage.get().then(active => {
      if (!active) {
        router.dismissTo('/home');
        return;
      }
      setEntry(active);
    });
    servicesRepository.list()
      .then(setServices)
      .catch(error => showAlert(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleCreate(name: string) {
    const created = await servicesRepository.create(name);
    setServices(current => [...current, created]);
    return created;
  }

  function toggle(option: NamedResource | null) {
    if (!option) return;
    setSelected(current => (
      current.some(item => item._id === option._id)
        ? current.filter(item => item._id !== option._id)
        : [...current, option]
    ));
  }

  async function handleFinish() {
    if (!entry || selected.length === 0 || saving) return;
    Keyboard.dismiss();
    setSaving(true);
    try {
      const finished = await Journey.stop(entry.id, {
        services: selected.map(item => item._id),
        details: details.trim() || undefined,
      });
      showAlert(journeySummary(finished, isAdmin), 'Jornada encerrada!');
      router.dismissTo('/home');
    } catch (error) {
      showAlert(getErrorMessage(error, 'Não foi possível encerrar a jornada.'));
      setSaving(false);
    }
  }

  return (
    <JourneyLayout
      title="Encerrar jornada"
      subtitle={entry ? `Serviços prestados para ${entry.companyName}:` : 'Serviços prestados:'}
      footer={(
        <>
          <JourneyButton variant="back" text="Voltar" onPress={() => router.back()} />
          <JourneyButton
            variant="stop"
            text="Encerrar"
            onPress={handleFinish}
            disabled={selected.length === 0}
            loading={saving}
          />
        </>
      )}
    >
      <Text style={journeyText.label}>Marque um ou mais serviços. A descrição é opcional.</Text>
      <UnderlineInput
        placeholder="Descrição (opcional)"
        value={details}
        onChangeText={setDetails}
        maxLength={500}
        returnKeyType="done"
        editable={!saving}
        style={styles.details}
      />
      <OptionPicker
        options={services}
        loading={loading}
        selectedIds={selected.map(item => item._id)}
        placeholder="Buscar ou cadastrar serviço"
        emptyText="Nenhum serviço cadastrado. Digite o nome para cadastrar."
        onSelect={toggle}
        onCreate={handleCreate}
      />
    </JourneyLayout>
  );
}

const styles = StyleSheet.create({
  details: {
    marginBottom: 12,
  },
});
