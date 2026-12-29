import { formatMetricSeconds } from '../../simulation/simulationMetrics';
import type { PatientInspection } from '../../simulation/patientJourney';

function formatJourneyTime(seconds: number): string {
  const day = Math.floor(seconds / 86400);
  const hour = Math.floor(seconds % 86400 / 3600);
  const minute = Math.floor(seconds % 3600 / 60);
  const second = Math.floor(seconds % 60);
  return `${String(day).padStart(2, '0')}:${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

const statusLabel: Record<PatientInspection['status'], string> = {
  walking: 'Walking', waiting: 'Waiting', 'being-served': 'Being served', admitted: 'In bed', discharged: 'Discharged', blocked: 'Blocked',
};

export function PatientInspectionPanel({ inspection, onClose }: { inspection: PatientInspection; onClose: () => void }) {
  return <section className="patientInspection" aria-label={`Patient P${inspection.patientId} inspection`} aria-live="polite">
    <header><div><span className="eyebrow">PATIENT JOURNEY</span><h2>P{inspection.patientId}</h2></div><button type="button" className="patientInspectionClose" onClick={onClose} aria-label="Close patient inspection">×</button></header>
    <div className={`patientInspectionStatus ${inspection.status}`}><span/>{statusLabel[inspection.status]}</div>
    <dl className="patientInspectionFacts">
      <div><dt>Current location</dt><dd>{inspection.location ?? 'Not recorded'}</dd></div>
      <div><dt>Queue position</dt><dd>{inspection.queuePosition === null ? '—' : `${inspection.queuePosition}`}</dd></div>
      <div><dt>Assigned OPD</dt><dd>{inspection.assignedOpd ?? '—'}</dd></div>
      <div><dt>Assigned staff</dt><dd>{inspection.assignedStaff ?? (inspection.status === 'being-served' ? 'Not recorded' : '—')}</dd></div>
      <div><dt>Arrival time</dt><dd>{inspection.arrivalTime === null ? 'Not recorded' : formatJourneyTime(inspection.arrivalTime)}</dd></div>
      <div><dt>Time spent waiting</dt><dd>{inspection.waitingSeconds === null ? 'Not recorded' : formatMetricSeconds(inspection.waitingSeconds)}</dd></div>
    </dl>
    {inspection.status === 'blocked' && <div className="patientBlockedReason"><b>Blocked reason</b><span>{inspection.blockedReason ?? 'Reason not recorded'}</span></div>}
    <div className="patientJourneyHeading">Recorded journey</div>
    {inspection.journey.length ? <ol className="patientJourneyList">{inspection.journey.map(item => <li key={item.id}><time>{formatJourneyTime(item.time)}</time><span><b>{item.label}</b>{item.staff && <small>Staff: {item.staff}</small>}{item.detail && <small>{item.detail}</small>}</span></li>)}</ol> : <p className="patientJourneyEmpty">No journey events recorded.</p>}
  </section>;
}
