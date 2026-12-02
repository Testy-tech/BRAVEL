import type { NavIconKey } from "@/config/nav";
import {
  BellIcon,
  HomeIcon,
  InboxIcon,
  LibraryIcon,
  MessageIcon,
  FlagIcon,
  PeopleIcon,
  SettingsIcon,
} from "@/components/app/app-icons";
import {
  AskIcon,
  ConsentIcon,
  DraftIcon,
  ResearchIcon,
  SummaryIcon,
  VerifiedLawyerIcon,
} from "@/components/marketing/icons";

const map = {
  home: HomeIcon,
  ask: AskIcon,
  research: ResearchIcon,
  lawyers: PeopleIcon,
  requests: ConsentIcon,
  inbox: InboxIcon,
  connections: MessageIcon,
  profile: VerifiedLawyerIcon,
  templates: DraftIcon,
  summarise: SummaryIcon,
  library: LibraryIcon,
  search: ResearchIcon,
  verify: VerifiedLawyerIcon,
  reports: FlagIcon,
  settings: SettingsIcon,
  bell: BellIcon,
} as const;

export function NavIcon({ name, className }: { name: NavIconKey | "bell"; className?: string }) {
  const Component = map[name];
  return <Component className={className} />;
}
