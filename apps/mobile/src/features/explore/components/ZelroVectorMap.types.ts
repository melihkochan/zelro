import type { PlaceCategory } from '@zelro/shared';
import type {
  FriendLiveLocation,
  PreviewMember,
  SavedPlace,
} from '@/features/groups/store/useDemoWorkspaceStore';

export type MapStyleMode = 'dark' | 'liberty' | 'positron';

export interface VectorRouteStopPoint {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  category: PlaceCategory;
  dayNumber?: number;
}

export interface VectorFriendPin extends FriendLiveLocation {
  member: PreviewMember;
}

export interface VectorMemoryPin {
  id: string;
  latitude: number;
  longitude: number;
  photoUrl: string;
  count: number;
  title: string;
  mood?: string;
  placeId?: string;
  groupId?: string;
}

export interface ZelroVectorMapProps {
  places: ReadonlyArray<SavedPlace>;
  friends: ReadonlyArray<VectorFriendPin>;
  routeStops?: ReadonlyArray<VectorRouteStopPoint>;
  memoryPins?: ReadonlyArray<VectorMemoryPin>;
  selectedPlaceId?: string | null;
  center: readonly [number, number]; // [longitude, latitude]
  zoom?: number;
  height?: number;
  isFullscreen?: boolean;
  topInset?: number;
  defaultMapStyle?: MapStyleMode;
  onToggleFullscreen?: () => void;
  onSelectPlace?: (placeId: string) => void;
  onSelectFriend?: (userId: string) => void;
  onSelectMemoryPin?: (pinId: string) => void;
}
