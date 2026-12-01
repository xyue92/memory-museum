import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PhaserGame } from "./game/PhaserGame";
import { TopBar } from "./ui/TopBar";
import { Overlays } from "./ui/Overlays";
import { RoomCaption } from "./ui/RoomCaption";
import { DoorHint } from "./ui/DoorHint";
import { OrientationHint } from "./ui/OrientationHint";
import { ListView } from "./ui/ListView";
import { hasSupabase } from "./lib/supabase";

export default function App() {
  const { t } = useTranslation();
  const [listView, setListView] = useState(false);
  const [muted, setMuted] = useState(true); // default low/off (docs §4)

  return (
    <div className="app">
      <TopBar
        listView={listView}
        onToggleView={() => setListView((v) => !v)}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
      />

      <main className="stage">
        {listView ? <ListView /> : <PhaserGame />}
        {!listView && <RoomCaption />}
        {!listView && <DoorHint />}
      </main>

      {!listView && <OrientationHint />}
      <Overlays />

      {!hasSupabase && (
        <div className="env-note" title=".env.local">
          {t("app.name")} · dev scene preview — Supabase not configured
        </div>
      )}
    </div>
  );
}
