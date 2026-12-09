import { CaseDetailSidebar } from "@/components/survivor/cases/case-detail-sidebar";
import { CaseOverviewPanels } from "@/components/survivor/cases/case-overview-panels";
import type { CaseDetail } from "@/components/survivor/cases/types";

export function CaseOverviewTab({ caseDetail, onMessages }: { caseDetail: CaseDetail; onMessages?: () => void }) {
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.95fr)]"><CaseOverviewPanels caseDetail={caseDetail} onMessages={onMessages} /><CaseDetailSidebar caseDetail={caseDetail} onMessages={onMessages} /></div>;
}
