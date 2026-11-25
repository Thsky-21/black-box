import ServerRouting from './01-ServerRouting';
import DataEscape from './02-DataEscape';
import LaserBounce from './03-LaserBounce';
import MicroPicross from './04-MicroPicross';
import TerminalHacker from './05-TerminalHacker';
import Codebreaker from './06-Codebreaker';
import ConstraintPassword from './07-ConstraintPassword';
import TowersOfHanoi from './08-TowersOfHanoi';
import ProtocolSequence from './09-ProtocolSequence';
import BinaryBomb from './10-BinaryBomb';
import AnomalyDetection from './11-AnomalyDetection';
import MemoryMatrix from './12-MemoryMatrix';

export const GAME_CATALOG = [
  { id: '01', key: '01-ServerRouting', name: 'Server Routing', component: ServerRouting, description: 'Route packets through complex topology.' },
  { id: '02', key: '02-DataEscape', name: 'Data Escape', component: DataEscape, description: 'Navigate firewalls and extract sensitive data.' },
  { id: '03', key: '03-LaserBounce', name: 'Laser Bounce', component: LaserBounce, description: 'Align mirrors to reflect beam onto target sensor.' },
  { id: '04', key: '04-MicroPicross', name: 'Micro Picross', component: MicroPicross, description: 'Decode nonogram logic grid from coordinate clues.' },
  { id: '05', key: '05-TerminalHacker', name: 'Terminal Hacker', component: TerminalHacker, description: 'Terminal password cracking with likeness feedback.' },
  { id: '06', key: '06-Codebreaker', name: 'Codebreaker', component: Codebreaker, description: 'Mastermind cipher cracking with position verification.' },
  { id: '07', key: '07-ConstraintPassword', name: 'Constraint Password', component: ConstraintPassword, description: 'Craft password satisfying expanding recursive rules.' },
  { id: '08', key: '08-TowersOfHanoi', name: 'Towers of Hanoi', component: TowersOfHanoi, description: 'Relocate power stacks obeying size hierarchy.' },
  { id: '09', key: '09-ProtocolSequence', name: 'Protocol Sequence', component: ProtocolSequence, description: 'Memorize and replay timed frequency impulses.' },
  { id: '10', key: '10-BinaryBomb', name: 'Binary Bomb', component: BinaryBomb, description: 'Solve sequential bitwise logic stages before detonation.' },
  { id: '11', key: '11-AnomalyDetection', name: 'Anomaly Detection', component: AnomalyDetection, description: 'Spot and isolate corrupt packets in high-speed stream.' },
  { id: '12', key: '12-MemoryMatrix', name: 'Memory Matrix', component: MemoryMatrix, description: 'Recall highlighted flash matrices at elevated tiers.' },
];

export {
  ServerRouting,
  DataEscape,
  LaserBounce,
  MicroPicross,
  TerminalHacker,
  Codebreaker,
  ConstraintPassword,
  TowersOfHanoi,
  ProtocolSequence,
  BinaryBomb,
  AnomalyDetection,
  MemoryMatrix,
};
