import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkline } from '../../shared/charts/index.js';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Drawer,
  EmptyState,
  ErrorState,
  LanguageSwitch,
  OfflineState,
  PinInput,
  RadioGroup,
  SampleBadge,
  SegmentedControl,
  Select,
  Skeleton,
  StatTile,
  Stepper,
  Switch,
  Table,
  Tabs,
  TextArea,
  TextField,
  ThemeToggle,
  Timeline,
  Tooltip,
  useToast,
  ZoneChip,
} from '../../shared/ui/index.js';

function Block({ title, children }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-display text-h3 text-ink">{title}</h3>
      {children}
    </section>
  );
}

export default function ComponentsSection() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [dialog, setDialog] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [pin, setPin] = useState('');
  const [segment, setSegment] = useState('week');
  const [radio, setRadio] = useState('a');
  const [select, setSelect] = useState('1');
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);

  const options = [1, 2, 3].map((n) => ({ value: String(n), label: t('sample.taluk', { n }) }));
  const rows = [
    { id: 'a', name: t('sample.farmer', { id: 'A' }), score: 71 },
    { id: 'b', name: t('sample.farmer', { id: 'B' }), score: 34 },
    { id: 'c', name: t('sample.farmer', { id: 'C' }), score: 52 },
  ];
  const columns = [
    { key: 'name', header: t('design.col.name'), sortable: true },
    { key: 'score', header: t('design.col.score'), sortable: true, align: 'end' },
  ];

  return (
    <div className="flex flex-col gap-8">
      <Block title={t('design.c.buttons')}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{t('design.c.primary')}</Button>
          <Button variant="secondary">{t('design.c.secondary')}</Button>
          <Button variant="ghost">{t('design.c.ghost')}</Button>
          <Button variant="danger">{t('design.c.danger')}</Button>
          <Button size="sm">{t('design.c.small')}</Button>
          <Button size="lg" icon={Plus}>
            {t('design.c.large')}
          </Button>
          <Button loading>{t('common.loading')}</Button>
          <Button disabled>{t('design.c.disabled')}</Button>
        </div>
      </Block>

      <Block title={t('design.c.fields')}>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label={t('design.c.text')} hint={t('design.c.hint')} />
          <TextField
            label={t('design.c.textError')}
            error={t('design.c.errorText')}
            defaultValue="x"
          />
          <TextArea label={t('design.c.area')} />
          <Select
            label={t('design.c.select')}
            options={options}
            value={select}
            onValueChange={setSelect}
          />
          <Checkbox label={t('design.c.checkbox')} checked={checked} onCheckedChange={setChecked} />
          <Switch label={t('design.c.switch')} checked={on} onCheckedChange={setOn} />
          <RadioGroup
            label={t('design.c.radio')}
            value={radio}
            onValueChange={setRadio}
            options={[
              { value: 'a', label: t('design.c.optionA') },
              { value: 'b', label: t('design.c.optionB') },
            ]}
          />
          <PinInput label={t('design.c.pin')} value={pin} onChange={setPin} />
          <SegmentedControl
            label={t('design.c.segmented')}
            value={segment}
            onValueChange={setSegment}
            options={[
              { value: 'week', label: t('design.c.week') },
              { value: 'month', label: t('design.c.month') },
            ]}
          />
        </div>
      </Block>

      <Block title={t('design.c.display')}>
        <div className="flex flex-wrap items-center gap-3">
          <ZoneChip zone="safe" />
          <ZoneChip zone="watch" />
          <ZoneChip zone="urgent" />
          <Badge>{t('design.c.neutral')}</Badge>
          <Badge tone="ok">{t('design.c.ok')}</Badge>
          <Badge tone="warn">{t('design.c.warn')}</Badge>
          <Badge tone="crit">{t('design.c.crit')}</Badge>
          <Badge tone="info">{t('design.c.info')}</Badge>
          <SampleBadge />
          <Avatar label={t('sample.person')} />
          <LanguageSwitch />
          <ThemeToggle />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <StatTile
            label={t('design.c.tile')}
            value="128"
            delta={{ direction: 'down', text: t('design.c.deltaDown') }}
            spark={<Sparkline data={[4, 6, 5, 8, 7, 9, 12]} title={t('design.c.tile')} />}
          />
          <Card edge="accent">
            <Card.Header title={t('design.c.card')} subtitle={t('design.c.cardSub')} />
            <Card.Body>{t('design.c.cardBody')}</Card.Body>
            <Card.Footer>{t('design.c.cardFooter')}</Card.Footer>
          </Card>
          <Card interactive edge="crit">
            <Card.Header title={t('design.c.cardLift')} />
            <Card.Body>{t('design.c.cardBody')}</Card.Body>
          </Card>
        </div>
      </Block>

      <Block title={t('design.c.navigation')}>
        <Tabs
          label={t('design.c.tabs')}
          items={[
            {
              value: 'one',
              label: t('design.c.tabOne'),
              content: <p className="text-body">{t('design.c.tabBody')}</p>,
            },
            {
              value: 'two',
              label: t('design.c.tabTwo'),
              content: <p className="text-body">{t('design.c.tabBody')}</p>,
            },
          ]}
        />
        <Stepper
          label={t('design.c.stepper')}
          current={1}
          steps={[1, 2, 3].map((n) => ({ label: t('farmer.checkIn.step', { n }) }))}
        />
        <Timeline
          label={t('design.c.timeline')}
          items={[
            { id: '1', title: t('design.c.eventOne'), time: '09:10', tone: 'ok' },
            {
              id: '2',
              title: t('design.c.eventTwo'),
              time: '09:25',
              body: t('design.c.eventBody'),
              tone: 'warn',
            },
          ]}
        />
      </Block>

      <Block title={t('design.c.overlays')}>
        <div className="flex flex-wrap items-center gap-3">
          <Tooltip content={t('design.c.tooltipText')}>
            <Button variant="secondary">{t('design.c.tooltip')}</Button>
          </Tooltip>
          <Button variant="secondary" onClick={() => setDialog(true)}>
            {t('design.c.openDialog')}
          </Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>
            {t('design.c.openDrawer')}
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast({
                title: t('design.c.toastTitle'),
                description: t('design.c.toastBody'),
                tone: 'ok',
              })
            }
          >
            {t('design.c.showToast')}
          </Button>
        </div>
        <Dialog
          open={dialog}
          onOpenChange={setDialog}
          title={t('design.c.dialogTitle')}
          description={t('design.c.dialogBody')}
          footer={<Button onClick={() => setDialog(false)}>{t('common.confirm')}</Button>}
        >
          <TextField label={t('design.c.text')} />
        </Dialog>
        <Drawer
          open={drawer}
          onOpenChange={setDrawer}
          title={t('design.c.drawerTitle')}
          description={t('design.c.dialogBody')}
        >
          <p className="text-body">{t('design.c.cardBody')}</p>
        </Drawer>
      </Block>

      <Block title={t('design.c.states')}>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <EmptyState />
          </Card>
          <Card>
            <ErrorState onRetry={() => {}} />
          </Card>
          <Card>
            <OfflineState onRetry={() => {}} />
          </Card>
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-16 w-full" />
        </div>
      </Block>

      <Block title={t('design.c.table')}>
        <Table caption={t('design.c.table')} columns={columns} rows={rows} />
      </Block>
    </div>
  );
}
