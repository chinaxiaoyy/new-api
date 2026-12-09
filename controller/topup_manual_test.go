package controller

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestRequestManualPayCreatesAndReusesPendingOrder(t *testing.T) {
	oldQuotaPerUnit := common.QuotaPerUnit
	oldDisplayType := operation_setting.GetGeneralSetting().QuotaDisplayType
	oldPrice := operation_setting.Price
	oldMinTopUp := operation_setting.MinTopUp
	oldDB, oldPath := model.DB, common.SQLitePath
	oldDatabaseType := common.MainDatabaseType()
	oldLogDatabaseType := common.LogDatabaseType()
	oldMasterNode := common.IsMasterNode
	oldRedisEnabled := common.RedisEnabled
	common.IsMasterNode = true
	common.RedisEnabled = false

	common.QuotaPerUnit = 500000
	operation_setting.GetGeneralSetting().QuotaDisplayType = operation_setting.QuotaDisplayTypeUSD
	operation_setting.Price = 7.3
	operation_setting.MinTopUp = 1

	paymentSetting := operation_setting.GetPaymentSetting()
	savedSetting := *paymentSetting
	common.SQLitePath = filepath.Join(t.TempDir(), "manual-topup.db")
	t.Setenv("SQL_DSN", "")
	t.Setenv("LOG_SQL_DSN", "")
	require.NoError(t, model.InitDB())
	t.Cleanup(func() {
		common.QuotaPerUnit = oldQuotaPerUnit
		operation_setting.GetGeneralSetting().QuotaDisplayType = oldDisplayType
		operation_setting.Price = oldPrice
		operation_setting.MinTopUp = oldMinTopUp
		*paymentSetting = savedSetting
		model.DB = oldDB
		common.SQLitePath = oldPath
		common.SetMainDatabaseType(oldDatabaseType)
		common.SetLogDatabaseType(oldLogDatabaseType)
		common.IsMasterNode = oldMasterNode
		common.RedisEnabled = oldRedisEnabled
	})

	db := model.DB
	require.NoError(t, db.Create(&model.User{
		Id:       42,
		Username: "manual-topup-user",
		Group:    "default",
		Status:   common.UserStatusEnabled,
	}).Error)

	*paymentSetting = operation_setting.PaymentSetting{
		ManualPaymentEnabled:   true,
		PayeeName:              "天睿海思",
		PayeeAccount:           "6222020000000000000",
		ComplianceConfirmed:    true,
		ComplianceTermsVersion: operation_setting.CurrentComplianceTermsVersion,
	}

	call := func() map[string]any {
		gin.SetMode(gin.TestMode)
		recorder := httptest.NewRecorder()
		ctx, _ := gin.CreateTestContext(recorder)
		ctx.Set("id", 42)
		ctx.Request = httptest.NewRequest(
			http.MethodPost,
			"/api/user/topup/manual",
			strings.NewReader(`{"amount":10}`),
		)
		ctx.Request.Header.Set("Content-Type", "application/json")

		RequestManualPay(ctx)

		var payload struct {
			Success bool           `json:"success"`
			Data    map[string]any `json:"data"`
		}
		require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &payload))
		require.True(t, payload.Success)
		return payload.Data
	}

	first := call()
	require.NotEmpty(t, first["trade_no"])
	assert.Equal(t, float64(10), first["amount"])
	assert.Equal(t, 73.0, first["money"])

	second := call()
	assert.Equal(t, first["trade_no"], second["trade_no"])

	var count int64
	require.NoError(t, db.Model(&model.TopUp{}).Count(&count).Error)
	assert.Equal(t, int64(1), count)

	var topUp model.TopUp
	require.NoError(t, db.First(&topUp).Error)
	assert.Equal(t, common.TopUpStatusPending, topUp.Status)
	assert.Equal(t, model.PaymentProviderManual, topUp.PaymentProvider)
	assert.Equal(t, int64(10), topUp.Amount)
}

func TestGetTopUpInfoReportsManualPayee(t *testing.T) {
	paymentSetting := operation_setting.GetPaymentSetting()
	savedSetting := *paymentSetting
	t.Cleanup(func() {
		*paymentSetting = savedSetting
	})

	*paymentSetting = operation_setting.PaymentSetting{
		ManualPaymentEnabled:   true,
		PayeeName:              "天睿海思",
		PayeeAccount:           "6222020000000000000",
		PayeeBank:              "Example Bank",
		ComplianceConfirmed:    true,
		ComplianceTermsVersion: operation_setting.CurrentComplianceTermsVersion,
	}

	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	ctx, _ := gin.CreateTestContext(recorder)
	ctx.Request = httptest.NewRequest(http.MethodGet, "/api/user/topup/info", nil)

	GetTopUpInfo(ctx)

	var payload struct {
		Success bool `json:"success"`
		Data    struct {
			EnableManual  bool           `json:"enable_manual_topup"`
			ManualPayment map[string]any `json:"manual_payment"`
		} `json:"data"`
	}
	require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &payload))
	require.True(t, payload.Success)
	assert.True(t, payload.Data.EnableManual)
	assert.Equal(t, "天睿海思", payload.Data.ManualPayment["payee_name"])
	assert.Equal(t, "6222020000000000000", payload.Data.ManualPayment["payee_account"])
	assert.Equal(t, "Example Bank", payload.Data.ManualPayment["payee_bank"])
}

func TestRequestManualPayRejectsUnconfiguredPayee(t *testing.T) {
	paymentSetting := operation_setting.GetPaymentSetting()
	savedSetting := *paymentSetting
	t.Cleanup(func() {
		*paymentSetting = savedSetting
	})

	*paymentSetting = operation_setting.PaymentSetting{
		ManualPaymentEnabled:   true,
		PayeeName:              "",
		PayeeAccount:           "",
		ComplianceConfirmed:    true,
		ComplianceTermsVersion: operation_setting.CurrentComplianceTermsVersion,
	}

	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	ctx, _ := gin.CreateTestContext(recorder)
	ctx.Set("id", 42)
	ctx.Request = httptest.NewRequest(
		http.MethodPost,
		"/api/user/topup/manual",
		strings.NewReader(`{"amount":10}`),
	)
	ctx.Request.Header.Set("Content-Type", "application/json")

	RequestManualPay(ctx)

	assert.JSONEq(t, `{"message":"error","data":"Manual payment is not configured","message_key":"Manual payment is not configured"}`, recorder.Body.String())
}
