import { showAlert } from '@/components/app-alert';
import { JourneyButton, JourneyLayout } from '@/components/journey';
import OptionPicker from '@/components/option-picker';
import UnderlineInput from '@/components/underline-input';
import Colors from '@/constants/colors';
import Fonts from '@/constants/fonts';
import { getErrorMessage } from '@/infra/api/api';
import { NamedResource, TimeEntry } from '@/infra/models';
import { CompaniesRepository } from '@/infra/repositories/companies.repository';
import { ServicesRepository } from '@/infra/repositories/services.repository';
import { TimeEntriesRepository } from '@/infra/repositories/time-entries.repository';
import { formatDate, formatTime, parseApiDate, refName } from '@/utils/time';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const timeEntriesRepository = new TimeEntriesRepository();
const companiesRepository = new CompaniesRepository();
const servicesRepository = new ServicesRepository();

function toIso(date: string, time: string): string | null {
  const match = `${date.trim()} ${time.trim()}`.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, day, month, year, hours, minutes] = match;
  const value = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes));
  return Number.isNaN(value.getTime()) ? null : value.toISOString();
}

export default function EditEntry() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [entry, setEntry] = useState<TimeEntry | null>(null);
  const [companies, setCompanies] = useState<NamedResource[]>([]);
  const [services, setServices] = useState<NamedResource[]>([]);
  const [company, setCompany] = useState<NamedResource | null>(null);
  const [selected, setSelected] = useState<NamedResource[]>([]);
  const [details, setDetails] = useState('');
  const [clockInDate, setClockInDate] = useState('');
  const [clockInTime, setClockInTime] = useState('');
  const [clockOutDate, setClockOutDate] = useState('');
  const [clockOutTime, setClockOutTime] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingCompany, setEditingCompany] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      timeEntriesRepository.get(id),
      companiesRepository.list(),
      servicesRepository.list(),
    ]).then(([loaded, companyList, serviceList]) => {
      const clockIn = parseApiDate(loaded.clock_in);
      const clockOut = parseApiDate(loaded.clock_out);
      const loadedServices = (loaded.services ?? []).filter((item): item is NamedResource => typeof item !== 'string');
      setEntry(loaded);
      setCompanies(companyList);
      setServices(serviceList);
      setCompany(typeof loaded.company === 'string' ? null : loaded.company);
      setSelected(loadedServices);
      setDetails(loaded.details ?? '');
      if (clockIn) {
        setClockInDate(formatDate(clockIn));
        setClockInTime(formatTime(clockIn));
      }
      if (clockOut) {
        setClockOutDate(formatDate(clockOut));
        setClockOutTime(formatTime(clockOut));
      }
    }).catch(error => showAlert(getErrorMessage(error, 'Não foi possível abrir o registro.')))
      .finally(() => setLoading(false));
  }, [id]);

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

  async function handleSave() {
    if (!id || !company || selected.length === 0 || saving) return;
    const clockIn = toIso(clockInDate, clockInTime);
    const clockOut = toIso(clockOutDate, clockOutTime);
    if (!clockIn || !clockOut) {
      showAlert('Use data dd/mm/aaaa e hora hh:mm.');
      return;
    }
    Keyboard.dismiss();
    setSaving(true);
    try {
      await timeEntriesRepository.update(id, {
        company: company._id,
        services: selected.map(item => item._id),
        details: details.trim(),
        clock_in: clockIn,
        clock_out: clockOut,
      });
      router.back();
    } catch (error) {
      showAlert(getErrorMessage(error, 'Não foi possível salvar o registro.'));
      setSaving(false);
    }
  }

  return (
    <JourneyLayout
      title="Editar registro"
      subtitle={company ? refName(company) : 'Registro'}
      footer={(
        <>
          <JourneyButton variant="back" text="Voltar" onPress={() => router.back()} />
          <JourneyButton
            variant="next"
            text="Salvar"
            onPress={handleSave}
            disabled={!company || selected.length === 0 || loading}
            loading={saving}
          />
        </>
      )}
    >
      <View style={styles.form}>
        <Text style={styles.label}>Empresa</Text>
        <TouchableOpacity onPress={() => setEditingCompany(current => !current)}>
          <Text style={styles.value}>{company ? refName(company) : 'Selecionar empresa'}</Text>
        </TouchableOpacity>
        {editingCompany && companies.map(item => (
          <TouchableOpacity key={item._id} onPress={() => { setCompany(item); setEditingCompany(false); }}>
            <Text style={[styles.option, item._id === company?._id && styles.optionSelected]}>{item.name}</Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>Entrada</Text>
        <View style={styles.timeRow}>
          <UnderlineInput value={clockInDate} onChangeText={setClockInDate} placeholder="dd/mm/aaaa" style={styles.timeInput} />
          <UnderlineInput value={clockInTime} onChangeText={setClockInTime} placeholder="hh:mm" style={styles.timeInput} />
        </View>
        <Text style={styles.label}>Saída</Text>
        <View style={styles.timeRow}>
          <UnderlineInput value={clockOutDate} onChangeText={setClockOutDate} placeholder="dd/mm/aaaa" style={styles.timeInput} />
          <UnderlineInput value={clockOutTime} onChangeText={setClockOutTime} placeholder="hh:mm" style={styles.timeInput} />
        </View>

        <Text style={styles.label}>Descrição</Text>
        <UnderlineInput
          value={details}
          onChangeText={setDetails}
          placeholder="Descrição (opcional)"
          maxLength={500}
        />

        <Text style={styles.label}>Serviços</Text>
        {selected.map(item => (
          <Text key={item._id} style={styles.optionSelected}>- {item.name}</Text>
        ))}
        <View style={styles.picker}>
          <OptionPicker
            options={services}
            loading={loading}
            selectedIds={selected.map(item => item._id)}
            placeholder="Buscar ou cadastrar serviço"
            emptyText={entry ? 'Nenhum serviço cadastrado.' : 'Carregando...'}
            onSelect={toggle}
            onCreate={handleCreate}
          />
        </View>
      </View>
    </JourneyLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    flex: 1,
    gap: 6,
  },
  label: {
    marginTop: 14,
    fontFamily: Fonts.signikaSemiBold,
    fontSize: 14,
    color: Colors.text_card,
  },
  value: {
    fontFamily: Fonts.alegreyaRegular,
    fontSize: 18,
    color: Colors.green_dark,
  },
  option: {
    paddingVertical: 8,
    fontFamily: Fonts.alegreyaRegular,
    fontSize: 16,
    color: Colors.text_card,
  },
  optionSelected: {
    fontFamily: Fonts.alegreyaBold,
    fontSize: 16,
    color: Colors.green_dark,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeInput: {
    flex: 1,
  },
  picker: {
    height: 280,
  },
});
