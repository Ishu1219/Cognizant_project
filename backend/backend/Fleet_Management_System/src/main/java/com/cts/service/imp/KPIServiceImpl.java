package com.cts.service.imp;

import com.cts.dto.request.CreateKPIRequest;
import com.cts.dto.request.UpdateKPIRequest;
import com.cts.dto.response.KPIResponse;
import com.cts.entity.KPI;
import com.cts.enums.*;
import com.cts.exception.NotExistException;
import com.cts.mapper.KPIMapper;
import com.cts.repository.*;
import com.cts.service.KPIService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class KPIServiceImpl implements KPIService {

    private final KPIRepository              kpiRepository;
    private final VehicleRepository          vehicleRepository;
    private final RouteRepository            routeRepository;
    private final DriverAssignmentRepository driverAssignmentRepository;
    private final TripLogRepository          tripLogRepository;
    private final MaintenancePlanRepository  maintenancePlanRepository;
    private final InspectionRecordRepository inspectionRecordRepository;
    private final PassengerReportRepository  passengerReportRepository;

    // ── Existing CRUD ─────────────────────────────────

    @Override
    public KPIResponse createKPI(CreateKPIRequest request) {
        KPI kpi = KPIMapper.toEntity(request);
        return KPIMapper.toResponse(kpiRepository.save(kpi));
    }

    @Override
    public KPI deleteKPI(Long id) {
        KPI existing = kpiRepository.findByKpiId(id);
        if (existing == null) throw new NotExistException("KPI not found with id: " + id);
        kpiRepository.deleteById(id);
        return existing;
    }

    @Override
    public KPIResponse updateKPI(Long id, UpdateKPIRequest request) {
        KPI kpi = kpiRepository.findById(id)
                .orElseThrow(() -> new NotExistException("KPI not found with id: " + id));
        if (request.getName()                != null) kpi.setName(request.getName());
        if (request.getDefinition()          != null) kpi.setDefinition(request.getDefinition());
        if (request.getTarget()              != null) kpi.setTarget(request.getTarget());
        if (request.getCurrentValue()        != null) kpi.setCurrentValue(request.getCurrentValue());
        if (request.getReportingPeriod()     != null) kpi.setReportingPeriod(request.getReportingPeriod());
        if (request.getOperationsManagerId() != null) kpi.setOperationsManagerId(request.getOperationsManagerId());
        return KPIMapper.toResponse(kpiRepository.save(kpi));
    }

    @Override
    public KPIResponse getKPIById(Long id) {
        return kpiRepository.findById(id)
                .map(KPIMapper::toResponse)
                .orElseThrow(() -> new NotExistException("KPI not found with id: " + id));
    }

    @Override
    public List<KPIResponse> getAllKPIs() {
        return kpiRepository.findAll().stream()
                .map(KPIMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<KPIResponse> getByOperationsManager(Long operationsManagerId) {
        return kpiRepository.findByOperationsManagerId(operationsManagerId).stream()
                .map(KPIMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<KPIResponse> getByReportingPeriod(String reportingPeriod) {
        ReportingPeriod period = ReportingPeriod.valueOf(reportingPeriod.toUpperCase());
        return kpiRepository.findByReportingPeriod(period).stream()
                .map(KPIMapper::toResponse).collect(Collectors.toList());
    }

    // ── Auto-Refresh KPIs ─────────────────────────────

    @Override
    public List<KPIResponse> refreshKPIs() {
        List<KPI> results = new ArrayList<>();

        // ── Vehicle data ──────────────────────────────
        long totalVehicles   = vehicleRepository.count();
        long activeVehicles  = vehicleRepository.findAll().stream()
                .filter(v -> v.getStatus() == VehicleStatus.ACTIVE).count();
        long inMaintVehicles = vehicleRepository.findAll().stream()
                .filter(v -> v.getStatus() == VehicleStatus.IN_MAINTENANCE).count();

        // ── Route data ────────────────────────────────
        long totalRoutes  = routeRepository.count();
        long activeRoutes = routeRepository.findAll().stream()
                .filter(r -> r.getRouteStatus() == RouteStatus.ACTIVE).count();

        // ── Trip log data ─────────────────────────────
        long totalTrips     = tripLogRepository.count();
        long completedTrips = tripLogRepository.findAll().stream()
                .filter(t -> t.getStatus() == TripLogStatus.COMPLETED).count();
        long cancelledTrips = tripLogRepository.findAll().stream()
                .filter(t -> t.getStatus() == TripLogStatus.CANCELLED).count();
        long delayedTrips   = tripLogRepository.findAll().stream()
                .filter(t -> t.getStatus() == TripLogStatus.DELAYED).count();

        // ── Assignment data ───────────────────────────
        long totalAssignments  = driverAssignmentRepository.count();
        long activeAssignments = driverAssignmentRepository.findAll().stream()
                .filter(a -> a.getStatus() == DriverAssignmentStatus.ASSIGNED
                          || a.getStatus() == DriverAssignmentStatus.ACTIVE).count();

        // ── Maintenance plan data ─────────────────────
        long totalPlans  = maintenancePlanRepository.count();
        long activePlans = maintenancePlanRepository.findAll().stream()
                .filter(p -> p.getStatus() == MaintenancePlanStatus.ACTIVE).count();

        // ── Inspection data ───────────────────────────
        long totalInspections     = inspectionRecordRepository.count();
        long completedInspections = inspectionRecordRepository.findAll().stream()
                .filter(i -> i.getStatus() == InspectionRecordStatus.COMPLETED).count();

        // ── Passenger report data ─────────────────────
        

        // ── Fleet Utilization KPIs (DAILY) ────────────
        results.add(upsert("Vehicle Utilization Rate",
                "Percentage of ACTIVE vehicles out of total fleet",
                80.0, pct(activeVehicles, totalVehicles), ReportingPeriod.DAILY));

        results.add(upsert("Vehicle Under Maintenance Rate",
                "Percentage of vehicles currently under maintenance",
                20.0, pct(inMaintVehicles, totalVehicles), ReportingPeriod.DAILY));

        results.add(upsert("Route Coverage Rate",
                "Percentage of ACTIVE routes out of total routes",
                90.0, pct(activeRoutes, totalRoutes), ReportingPeriod.DAILY));

        results.add(upsert("Driver Assignment Rate",
                "Percentage of ASSIGNED or ACTIVE assignments out of total",
                85.0, pct(activeAssignments, totalAssignments), ReportingPeriod.DAILY));

        // ── Trip Logging KPIs (WEEKLY) ────────────────
        results.add(upsert("Trip Completion Rate",
                "Percentage of COMPLETED trips out of total trips logged",
                90.0, pct(completedTrips, totalTrips), ReportingPeriod.WEEKLY));

        results.add(upsert("Trip Cancellation Rate",
                "Percentage of CANCELLED trips out of total trips logged",
                10.0, pct(cancelledTrips, totalTrips), ReportingPeriod.WEEKLY));

        results.add(upsert("Trip Delay Rate",
                "Percentage of DELAYED trips out of total trips logged",
                15.0, pct(delayedTrips, totalTrips), ReportingPeriod.WEEKLY));

        long onTime = completedTrips - delayedTrips;
        results.add(upsert("On-Time Trip Rate",
                "Percentage of completed trips that were not delayed",
                85.0, pct(onTime < 0 ? 0 : onTime, totalTrips), ReportingPeriod.WEEKLY));

        // ── Maintenance KPIs (MONTHLY) ────────────────
        results.add(upsert("Maintenance Plan Compliance",
                "Percentage of ACTIVE maintenance plans out of total",
                75.0, pct(activePlans, totalPlans), ReportingPeriod.MONTHLY));

        results.add(upsert("Inspection Completion Rate",
                "Percentage of COMPLETED inspections out of total",
                80.0, pct(completedInspections, totalInspections), ReportingPeriod.MONTHLY));

        // ── Safety KPIs (MONTHLY) ─────────────────────
       

        return results.stream().map(KPIMapper::toResponse).collect(Collectors.toList());
    }

    // ── Helpers ───────────────────────────────────────

    private double pct(long value, long total) {
        if (total == 0) return 0.0;
        return Math.round((double) value / total * 10000.0) / 100.0;
    }

    private KPI upsert(String name, String definition,
                       Double target, Double currentValue,
                       ReportingPeriod period) {
        KPI kpi = kpiRepository.findByName(name)
                .orElse(KPI.builder().name(name).build());
        kpi.setDefinition(definition);
        kpi.setTarget(target);
        kpi.setCurrentValue(currentValue);
        kpi.setReportingPeriod(period);
        return kpiRepository.save(kpi);
    }
}