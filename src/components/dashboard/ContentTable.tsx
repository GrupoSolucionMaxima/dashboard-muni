import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { FileText, Calendar, MapPin, StickyNote } from "lucide-react";
import { useNavigate } from "react-router-dom";

export type ContentItem = {
  id: string;
  title: string;
  category: string;
  uploadDate: string;
  publishDate: string;
  status: "queue" | "finished";
  notes: string;
};

interface ContentTableProps {
  content: ContentItem[];
  selectedItems: Set<string>;
  onToggleSelection: (id: string) => void;
  /** Cuando es false, las filas no son clickeables (solo el checkbox) */
  rowClickable?: boolean;
}

const ContentTable = ({
  content,
  selectedItems,
  onToggleSelection,
  rowClickable = true,
}: ContentTableProps) => {
  const navigate = useNavigate();

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="w-12 px-4 py-3"></th>
              <th className="px-4 py-3 text-left">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  <span className="font-semibold">Resumen</span>
                </div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span className="font-semibold">Fechas de carga</span>
                </div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span className="font-semibold">Situación</span>
                </div>
              </th>
              <th className="px-4 py-3 text-left">
                <div className="flex items-center gap-2">
                  <StickyNote className="w-4 h-4" />
                  <span className="font-semibold">Notas</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {content.map((item) => {
              const trBase =
                "border-t border-border transition-colors";
              const trHover = rowClickable ? "hover:bg-muted/30 cursor-pointer" : "cursor-default";
              const onRowClick = rowClickable
                ? () => navigate(`/content/${item.id}`)
                : undefined;

              return (
                <tr
                  key={item.id}
                  className={`${trBase} ${trHover}`}
                  onClick={onRowClick}
                >
                  <td
                    className="px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={selectedItems.has(item.id)}
                      onCheckedChange={() => onToggleSelection(item.id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium">{item.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(item.uploadDate).toLocaleDateString("es-ES")}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={item.status === "finished" ? "default" : "secondary"}
                      style={{
                        backgroundColor:
                          item.status === "finished"
                            ? "hsl(var(--status-finished))"
                            : "hsl(var(--status-queue))",
                        color:
                          item.status === "finished"
                            ? "white"
                            : "hsl(var(--foreground))",
                      }}
                    >
                      {item.status === "finished" ? "Finalizado" : "En cola"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-sm">
                    {item.notes}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ContentTable;
